<?php

namespace App\Modules\Sales\Services;

use App\Modules\Inventory\Services\InventoryService;
use App\Modules\Finance\Services\JournalService;
use Illuminate\Support\Facades\DB;
use Exception;

class ServiceCostingService
{
    public function __construct(
        protected InventoryService $inventoryService,
        protected JournalService $journalService
    ) {}

    /**
     * Executes BOM costing when a Service Order is COMPLETED:
     * 1. Issues materials from stock according to BOM recipe (+ waste factor)
     * 2. Computes labor and overhead allocation
     * 3. Generates the 3-part HPP journal (Table 4.3 Events 6a, 6b, 6c)
     */
    public function completeServiceOrder(int $serviceOrderId, string $postedBy = 'Finance Lead'): array
    {
        return DB::transaction(function () use ($serviceOrderId, $postedBy) {
            $order = DB::table('sal_service_orders')->where('id', $serviceOrderId)->lockForUpdate()->first();
            if (!$order) {
                throw new Exception("Service order ID {$serviceOrderId} tidak ditemukan.");
            }
            if ($order->status === 'COMPLETED') {
                throw new Exception("Service order ini sudah berstatus COMPLETED.");
            }

            $bom = DB::table('mst_boms')->where('id', $order->bom_id)->first();
            $rates = DB::table('mst_service_rates')->where('service_item_id', $order->service_item_id)->first();
            $serviceItem = DB::table('mst_items')->where('id', $order->service_item_id)->first();

            $bomLines = DB::table('mst_bom_lines')->where('bom_id', $bom->id)->get();

            $totalMaterialCost = 0.0;
            $materialUsageData = [];

            // 1. Issue materials via Moving Average
            foreach ($bomLines as $line) {
                $actualQty = $line->qty * (1 + ($line->waste_pct / 100));
                
                $issue = $this->inventoryService->issueStock(
                    itemId: $line->material_item_id,
                    warehouseId: 1, // Main Warehouse
                    qtyOut: $actualQty,
                    sourceType: 'SERVICE_ORDER',
                    sourceId: $order->id,
                    movementType: 'SERVICE_USAGE'
                );

                $totalMaterialCost += $issue['total_cogs'];

                $materialUsageData[] = [
                    'service_order_id' => $order->id,
                    'item_id' => $line->material_item_id,
                    'bom_qty' => $line->qty,
                    'actual_qty' => $actualQty,
                    'unit_cost' => $issue['unit_cogs'],
                    'total_cost' => $issue['total_cogs'],
                    'stock_movement_id' => $issue['movement_id'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }

            // 2. Compute Labor Cost
            $laborCost = 0.0;
            if ($rates && $rates->labor_mode === 'FLAT') {
                $laborCost = (float) $rates->labor_rate;
            }

            // 3. Compute Overhead Cost
            $overheadCost = 0.0;
            if ($rates) {
                if ($rates->overhead_mode === 'FLAT') {
                    $overheadCost = (float) $rates->overhead_value;
                } elseif ($rates->overhead_mode === 'PCT_REVENUE') {
                    $overheadCost = round(($serviceItem->sell_price * $rates->overhead_value) / 100, 2);
                } elseif ($rates->overhead_mode === 'PCT_LABOR') {
                    $overheadCost = round(($laborCost * $rates->overhead_value) / 100, 2);
                }
            }

            $totalCogs = $totalMaterialCost + $laborCost + $overheadCost;
            $now = now();

            // 4. Insert material usage records
            DB::table('sal_service_material_usage')->insert($materialUsageData);

            // 5. Generate 3-part HPP Journal (Events 6a, 6b, 6c with BU = SERVICE)
            $activePeriod = DB::table('fin_fiscal_periods')->where('status', 'OPEN')->orderByDesc('id')->first();
            $serviceBuId = DB::table('mst_business_units')->where('code', 'SERVICE')->value('id');

            // Account mappings
            $accHppBahan = DB::table('mst_coa')->where('code', '5-2100')->value('id');
            $accPersediaanBahan = DB::table('mst_coa')->where('code', '1-1410')->value('id');
            $accHppUpah = DB::table('mst_coa')->where('code', '5-2200')->value('id');
            $accHutangUpah = DB::table('mst_coa')->where('code', '2-1200')->value('id');
            $accHppOverhead = DB::table('mst_coa')->where('code', '5-2300')->value('id');
            $accAlokasiOverhead = DB::table('mst_coa')->where('code', '5-2900')->value('id');

            $journalLines = [
                // 6a: HPP Bahan
                ['account_id' => $accHppBahan, 'business_unit_id' => $serviceBuId, 'debit' => $totalMaterialCost, 'credit' => 0, 'memo' => "HPP Bahan BOM Service #{$order->id}"],
                ['account_id' => $accPersediaanBahan, 'business_unit_id' => null, 'debit' => 0, 'credit' => $totalMaterialCost, 'memo' => "Pengurangan Stok Bahan Jasa #{$order->id}"],
                // 6b: HPP Upah
                ['account_id' => $accHppUpah, 'business_unit_id' => $serviceBuId, 'debit' => $laborCost, 'credit' => 0, 'memo' => "HPP Upah Teknisi Service #{$order->id}"],
                ['account_id' => $accHutangUpah, 'business_unit_id' => null, 'debit' => 0, 'credit' => $laborCost, 'memo' => "Hutang Upah Teknisi #{$order->id}"],
                // 6c: HPP Overhead
                ['account_id' => $accHppOverhead, 'business_unit_id' => $serviceBuId, 'debit' => $overheadCost, 'credit' => 0, 'memo' => "HPP Overhead Service #{$order->id}"],
                ['account_id' => $accAlokasiOverhead, 'business_unit_id' => $serviceBuId, 'debit' => 0, 'credit' => $overheadCost, 'memo' => "Alokasi Overhead Kontra #{$order->id}"],
            ];

            $journalId = $this->journalService->createJournal([
                'journal_date' => date('Y-m-d'),
                'period_id' => $activePeriod->id,
                'source_type' => 'SERVICE_ORDER',
                'source_id' => $order->id,
                'event' => 'POST',
                'description' => "Pengakuan HPP Jasa Selesai #{$order->id} ({$serviceItem->name})",
                'posted_by' => $postedBy,
                'lines' => $journalLines,
            ]);

            // 6. Update order status
            DB::table('sal_service_orders')->where('id', $order->id)->update([
                'status' => 'COMPLETED',
                'completed_at' => $now,
                'material_cost' => $totalMaterialCost,
                'labor_cost' => $laborCost,
                'overhead_cost' => $overheadCost,
                'total_cogs' => $totalCogs,
                'updated_at' => $now,
            ]);

            return [
                'status' => 'COMPLETED',
                'material_cost' => $totalMaterialCost,
                'labor_cost' => $laborCost,
                'overhead_cost' => $overheadCost,
                'total_cogs' => $totalCogs,
                'journal_id' => $journalId,
            ];
        });
    }
}
