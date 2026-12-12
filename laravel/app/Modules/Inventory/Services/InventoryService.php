<?php

namespace App\Modules\Inventory\Services;

use Illuminate\Support\Facades\DB;
use Exception;

class InventoryService
{
    /**
     * Compute new Moving Average unit cost:
     * avg_cost_baru = (qty_lama * avg_cost_lama + qty_masuk * net_unit_cost) / (qty_lama + qty_masuk)
     */
    public static function calculateMovingAverage(float $oldQty, float $oldAvgCost, float $inQty, float $netUnitCost): array
    {
        if ($inQty <= 0) {
            throw new Exception("Kuantitas masuk harus lebih besar dari 0");
        }

        $currentQty = max(0, $oldQty);
        $totalQty = $currentQty + $inQty;

        $oldValue = $currentQty * $oldAvgCost;
        $incomingValue = $inQty * $netUnitCost;
        $newTotalValue = $oldValue + $incomingValue;
        $newAvgCost = round($newTotalValue / $totalQty, 4);

        return [
            'new_qty' => $totalQty,
            'new_avg_cost' => $newAvgCost,
            'total_value' => round($totalQty * $newAvgCost, 2),
        ];
    }

    /**
     * Process stock receipt with pessimistic row-level locking (SELECT ... FOR UPDATE).
     */
    public function receiveStock(
        int $itemId,
        int $warehouseId,
        float $qtyIn,
        float $netUnitCost,
        string $sourceType,
        int $sourceId,
        string $movementType = 'PURCHASE_IN'
    ): array {
        return DB::transaction(function () use ($itemId, $warehouseId, $qtyIn, $netUnitCost, $sourceType, $sourceId, $movementType) {
            $balance = DB::table('inv_stock_balances')
                ->where('item_id', $itemId)
                ->where('warehouse_id', $warehouseId)
                ->lockForUpdate()
                ->first();

            $oldQty = $balance ? (float) $balance->qty_on_hand : 0.0;
            $oldAvgCost = $balance ? (float) $balance->avg_cost : 0.0;

            $calc = self::calculateMovingAverage($oldQty, $oldAvgCost, $qtyIn, $netUnitCost);
            $now = now();

            if ($balance) {
                DB::table('inv_stock_balances')
                    ->where('id', $balance->id)
                    ->update([
                        'qty_on_hand' => $calc['new_qty'],
                        'avg_cost' => $calc['new_avg_cost'],
                        'total_value' => $calc['total_value'],
                        'updated_at' => $now,
                    ]);
            } else {
                DB::table('inv_stock_balances')->insert([
                    'item_id' => $itemId,
                    'warehouse_id' => $warehouseId,
                    'qty_on_hand' => $calc['new_qty'],
                    'avg_cost' => $calc['new_avg_cost'],
                    'total_value' => $calc['total_value'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            $movementId = DB::table('inv_stock_movements')->insertGetId([
                'item_id' => $itemId,
                'warehouse_id' => $warehouseId,
                'movement_date' => $now,
                'movement_type' => $movementType,
                'qty_in' => $qtyIn,
                'qty_out' => 0,
                'unit_cost' => $netUnitCost,
                'total_cost' => round($qtyIn * $netUnitCost, 2),
                'qty_after' => $calc['new_qty'],
                'avg_cost_after' => $calc['new_avg_cost'],
                'source_type' => $sourceType,
                'source_id' => $sourceId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            return [
                'new_qty' => $calc['new_qty'],
                'new_avg_cost' => $calc['new_avg_cost'],
                'movement_id' => $movementId,
            ];
        });
    }

    /**
     * Issue stock using current moving average cost (avg_cost does not change on outbound).
     */
    public function issueStock(
        int $itemId,
        int $warehouseId,
        float $qtyOut,
        string $sourceType,
        int $sourceId,
        string $movementType = 'SALE_OUT',
        bool $allowNegative = false
    ): array {
        return DB::transaction(function () use ($itemId, $warehouseId, $qtyOut, $sourceType, $sourceId, $movementType, $allowNegative) {
            $balance = DB::table('inv_stock_balances')
                ->where('item_id', $itemId)
                ->where('warehouse_id', $warehouseId)
                ->lockForUpdate()
                ->first();

            $availableQty = $balance ? (float) $balance->qty_on_hand : 0.0;
            $currentAvgCost = $balance ? (float) $balance->avg_cost : 0.0;

            if (!$allowNegative && $availableQty < $qtyOut) {
                throw new Exception("Stok tidak mencukupi untuk item ID {$itemId}. Tersedia: {$availableQty}, diminta: {$qtyOut}");
            }

            $newQty = $availableQty - $qtyOut;
            $totalCogs = round($qtyOut * $currentAvgCost, 2);
            $newTotalValue = round($newQty * $currentAvgCost, 2);
            $now = now();

            DB::table('inv_stock_balances')
                ->where('id', $balance->id)
                ->update([
                    'qty_on_hand' => $newQty,
                    'total_value' => $newTotalValue,
                    'updated_at' => $now,
                ]);

            $movementId = DB::table('inv_stock_movements')->insertGetId([
                'item_id' => $itemId,
                'warehouse_id' => $warehouseId,
                'movement_date' => $now,
                'movement_type' => $movementType,
                'qty_in' => 0,
                'qty_out' => $qtyOut,
                'unit_cost' => $currentAvgCost,
                'total_cost' => $totalCogs,
                'qty_after' => $newQty,
                'avg_cost_after' => $currentAvgCost,
                'source_type' => $sourceType,
                'source_id' => $sourceId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            return [
                'unit_cogs' => $currentAvgCost,
                'total_cogs' => $totalCogs,
                'new_qty' => $newQty,
                'movement_id' => $movementId,
            ];
        });
    }
}
