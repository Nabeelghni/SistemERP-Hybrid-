<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations according to Finance Engine PRD Section 2.2.
     */
    public function up(): void
    {
        // A. SYSTEM & RBAC
        Schema::create('sys_users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_login_at')->nullable();
            $table->timestamps();
        });

        Schema::create('sys_roles', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // cashier, finance, executive, admin
            $table->string('description')->nullable();
            $table->timestamps();
        });

        Schema::create('sys_permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('module');
            $table->timestamps();
        });

        Schema::create('sys_role_user', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained('sys_users')->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('sys_roles')->cascadeOnDelete();
            $table->primary(['user_id', 'role_id']);
        });

        Schema::create('sys_role_permission', function (Blueprint $table) {
            $table->foreignId('role_id')->constrained('sys_roles')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('sys_permissions')->cascadeOnDelete();
            $table->primary(['role_id', 'permission_id']);
        });

        Schema::create('sys_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('sys_users')->nullOnDelete();
            $table->string('event');
            $table->string('auditable_type');
            $table->unsignedBigInteger('auditable_id');
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->string('ip_address')->nullable();
            $table->timestamps();

            $table->index(['auditable_type', 'auditable_id']);
        });

        // B. MASTER DATA
        Schema::create('mst_business_units', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique(); // MATERIAL, SERVICE, COMMON
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('mst_coa', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->enum('type', ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'COGS', 'EXPENSE']);
            $table->enum('normal_balance', ['D', 'C']);
            $table->foreignId('parent_id')->nullable()->constrained('mst_coa')->restrictOnDelete();
            $table->boolean('is_postable')->default(true);
            $table->boolean('requires_bu')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('mst_uoms', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('mst_item_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type')->default('MATERIAL');
            $table->foreignId('parent_id')->nullable()->constrained('mst_item_categories')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('mst_items', function (Blueprint $table) {
            $table->id();
            $table->string('sku')->unique();
            $table->string('name');
            $table->enum('type', ['MATERIAL', 'SERVICE', 'ASSET']);
            $table->foreignId('category_id')->nullable()->constrained('mst_item_categories')->nullOnDelete();
            $table->foreignId('uom_id')->nullable()->constrained('mst_uoms')->nullOnDelete();
            $table->foreignId('business_unit_id')->nullable()->constrained('mst_business_units')->nullOnDelete();
            $table->decimal('sell_price', 18, 2)->default(0);
            $table->boolean('is_stockable')->default(true);
            $table->foreignId('inventory_account_id')->nullable()->constrained('mst_coa')->nullOnDelete();
            $table->foreignId('revenue_account_id')->nullable()->constrained('mst_coa')->nullOnDelete();
            $table->foreignId('cogs_account_id')->nullable()->constrained('mst_coa')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('mst_boms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_item_id')->constrained('mst_items')->cascadeOnDelete();
            $table->unsignedInteger('version')->default(1);
            $table->date('effective_date');
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['service_item_id', 'version']);
        });

        Schema::create('mst_bom_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('bom_id')->constrained('mst_boms')->cascadeOnDelete();
            $table->foreignId('material_item_id')->constrained('mst_items')->restrictOnDelete();
            $table->decimal('qty', 18, 4);
            $table->decimal('waste_pct', 5, 2)->default(0);
            $table->foreignId('uom_id')->nullable()->constrained('mst_uoms')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('mst_service_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_item_id')->constrained('mst_items')->cascadeOnDelete();
            $table->enum('labor_mode', ['FLAT', 'HOURLY'])->default('FLAT');
            $table->decimal('labor_rate', 18, 2)->default(0);
            $table->enum('overhead_mode', ['FLAT', 'PCT_REVENUE', 'PCT_LABOR', 'NONE'])->default('FLAT');
            $table->decimal('overhead_value', 18, 4)->default(0);
            $table->date('effective_date');
            $table->timestamps();
        });

        Schema::create('mst_partners', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->enum('type', ['CUSTOMER', 'VENDOR', 'BOTH']);
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->unsignedInteger('payment_term_days')->default(0);
            $table->decimal('credit_limit', 18, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('mst_warehouses', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        // C. INVENTORI (MOVING AVERAGE)
        Schema::create('inv_stock_balances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('mst_items')->cascadeOnDelete();
            $table->foreignId('warehouse_id')->constrained('mst_warehouses')->cascadeOnDelete();
            $table->decimal('qty_on_hand', 18, 4)->default(0);
            $table->decimal('avg_cost', 18, 4)->default(0);
            $table->decimal('total_value', 18, 2)->default(0);
            $table->timestamps();

            $table->unique(['item_id', 'warehouse_id']);
        });

        Schema::create('inv_stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('mst_items')->restrictOnDelete();
            $table->foreignId('warehouse_id')->constrained('mst_warehouses')->restrictOnDelete();
            $table->dateTime('movement_date');
            $table->enum('movement_type', [
                'PURCHASE_IN', 'PURCHASE_RETURN', 'SALE_OUT', 'SALE_RETURN',
                'SERVICE_USAGE', 'ADJUSTMENT', 'OPENING'
            ]);
            $table->decimal('qty_in', 18, 4)->default(0);
            $table->decimal('qty_out', 18, 4)->default(0);
            $table->decimal('unit_cost', 18, 4)->default(0);
            $table->decimal('total_cost', 18, 2)->default(0);
            $table->decimal('qty_after', 18, 4);
            $table->decimal('avg_cost_after', 18, 4);
            $table->string('source_type');
            $table->unsignedBigInteger('source_id');
            $table->unsignedBigInteger('journal_id')->nullable();
            $table->timestamps();

            $table->index(['item_id', 'movement_date']);
            $table->index(['source_type', 'source_id']);
        });

        // D. GENERAL LEDGER
        Schema::create('fin_fiscal_periods', function (Blueprint $table) {
            $table->id();
            $table->unsignedSmallInteger('year');
            $table->unsignedTinyInteger('month');
            $table->date('start_date');
            $table->date('end_date');
            $table->enum('status', ['OPEN', 'CLOSED'])->default('OPEN');
            $table->timestamps();

            $table->unique(['year', 'month']);
        });

        Schema::create('fin_journals', function (Blueprint $table) {
            $table->id();
            $table->string('journal_no')->unique();
            $table->date('journal_date');
            $table->foreignId('period_id')->constrained('fin_fiscal_periods')->restrictOnDelete();
            $table->string('source_type');
            $table->unsignedBigInteger('source_id');
            $table->string('event');
            $table->text('description');
            $table->decimal('total_debit', 18, 2);
            $table->decimal('total_credit', 18, 2);
            $table->enum('status', ['POSTED', 'REVERSED'])->default('POSTED');
            $table->foreignId('reversal_of_id')->nullable()->constrained('fin_journals')->nullOnDelete();
            $table->string('posted_by');
            $table->timestamps();

            $table->unique(['source_type', 'source_id', 'event']);
            $table->index(['journal_date']);
        });

        Schema::create('fin_journal_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('journal_id')->constrained('fin_journals')->cascadeOnDelete();
            $table->unsignedInteger('line_no');
            $table->foreignId('account_id')->constrained('mst_coa')->restrictOnDelete();
            $table->foreignId('business_unit_id')->nullable()->constrained('mst_business_units')->nullOnDelete();
            $table->foreignId('partner_id')->nullable()->constrained('mst_partners')->nullOnDelete();
            $table->decimal('debit', 18, 2)->default(0);
            $table->decimal('credit', 18, 2)->default(0);
            $table->string('memo')->nullable();
            $table->timestamps();

            $table->index(['account_id', 'business_unit_id']);
            $table->index(['journal_id']);
        });

        // E. PROCUREMENT (AP)
        Schema::create('pur_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('number')->unique();
            $table->foreignId('vendor_id')->constrained('mst_partners')->restrictOnDelete();
            $table->date('invoice_date');
            $table->date('due_date');
            $table->foreignId('warehouse_id')->constrained('mst_warehouses')->restrictOnDelete();
            $table->decimal('subtotal', 18, 2);
            $table->decimal('discount_total', 18, 2)->default(0);
            $table->decimal('tax_total', 18, 2)->default(0);
            $table->decimal('grand_total', 18, 2);
            $table->decimal('paid_amount', 18, 2)->default(0);
            $table->decimal('balance', 18, 2);
            $table->enum('payment_status', ['UNPAID', 'PARTIAL', 'PAID'])->default('UNPAID');
            $table->enum('status', ['DRAFT', 'POSTED', 'VOID'])->default('DRAFT');
            $table->foreignId('journal_id')->nullable()->constrained('fin_journals')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->string('idempotency_key')->unique()->nullable();
            $table->timestamps();

            $table->index(['vendor_id', 'due_date']);
        });

        Schema::create('pur_invoice_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained('pur_invoices')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('mst_items')->restrictOnDelete();
            $table->decimal('qty', 18, 4);
            $table->decimal('unit_price', 18, 2);
            $table->decimal('discount', 18, 2)->default(0);
            $table->decimal('line_total', 18, 2);
            $table->decimal('net_unit_cost', 18, 4); // Moving Average Basis
            $table->timestamps();
        });

        // F. SALES (AR) & SERVICE ORDERS
        Schema::create('sal_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('number')->unique();
            $table->foreignId('customer_id')->constrained('mst_partners')->restrictOnDelete();
            $table->date('invoice_date');
            $table->date('due_date');
            $table->foreignId('business_unit_id')->constrained('mst_business_units')->restrictOnDelete();
            $table->enum('sales_type', ['DIRECT_SALE', 'SERVICE']);
            $table->enum('payment_method', ['CASH', 'CREDIT']);
            $table->decimal('subtotal', 18, 2);
            $table->decimal('discount_total', 18, 2)->default(0);
            $table->decimal('tax_total', 18, 2)->default(0);
            $table->decimal('grand_total', 18, 2);
            $table->decimal('paid_amount', 18, 2)->default(0);
            $table->decimal('balance', 18, 2);
            $table->enum('payment_status', ['UNPAID', 'PARTIAL', 'PAID'])->default('UNPAID');
            $table->enum('status', ['DRAFT', 'POSTED', 'VOID'])->default('DRAFT');
            $table->foreignId('journal_id')->nullable()->constrained('fin_journals')->nullOnDelete();
            $table->string('idempotency_key')->unique()->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['customer_id', 'due_date']);
            $table->index(['invoice_date', 'business_unit_id']);
        });

        Schema::create('sal_invoice_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained('sal_invoices')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('mst_items')->restrictOnDelete();
            $table->decimal('qty', 18, 4);
            $table->decimal('unit_price', 18, 2);
            $table->decimal('discount', 18, 2)->default(0);
            $table->decimal('line_total', 18, 2);
            $table->decimal('unit_cogs', 18, 4)->default(0);
            $table->decimal('total_cogs', 18, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('sal_service_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->nullable()->constrained('sal_invoices')->nullOnDelete();
            $table->foreignId('service_item_id')->constrained('mst_items')->restrictOnDelete();
            $table->foreignId('bom_id')->constrained('mst_boms')->restrictOnDelete();
            $table->unsignedInteger('bom_version');
            $table->dateTime('scheduled_at');
            $table->dateTime('completed_at')->nullable();
            $table->enum('status', ['DRAFT', 'SCHEDULED', 'COMPLETED', 'CANCELLED'])->default('DRAFT');
            $table->decimal('material_cost', 18, 2)->default(0);
            $table->decimal('labor_cost', 18, 2)->default(0);
            $table->decimal('overhead_cost', 18, 2)->default(0);
            $table->decimal('total_cogs', 18, 2)->default(0);
            $table->string('location')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('sal_service_material_usage', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_order_id')->constrained('sal_service_orders')->cascadeOnDelete();
            $table->foreignId('item_id')->constrained('mst_items')->restrictOnDelete();
            $table->decimal('bom_qty', 18, 4);
            $table->decimal('actual_qty', 18, 4);
            $table->decimal('unit_cost', 18, 4);
            $table->decimal('total_cost', 18, 2);
            $table->foreignId('stock_movement_id')->nullable()->constrained('inv_stock_movements')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('sal_service_labor', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_order_id')->constrained('sal_service_orders')->cascadeOnDelete();
            $table->string('worker_name');
            $table->decimal('hours', 8, 2)->default(0);
            $table->decimal('rate', 18, 2)->default(0);
            $table->decimal('amount', 18, 2)->default(0);
            $table->timestamps();
        });

        // G. CASH & BANK
        Schema::create('cash_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->enum('type', ['CASH', 'BANK']);
            $table->foreignId('coa_id')->constrained('mst_coa')->restrictOnDelete();
            $table->string('bank_name')->nullable();
            $table->string('account_number')->nullable();
            $table->decimal('balance', 18, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('cash_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('number')->unique();
            $table->date('trx_date');
            $table->enum('type', ['IN', 'OUT', 'TRANSFER']);
            $table->foreignId('cash_account_id')->constrained('cash_accounts')->restrictOnDelete();
            $table->foreignId('counter_account_id')->constrained('mst_coa')->restrictOnDelete();
            $table->foreignId('business_unit_id')->nullable()->constrained('mst_business_units')->nullOnDelete();
            $table->decimal('amount', 18, 2);
            $table->string('description');
            $table->enum('status', ['POSTED', 'VOID'])->default('POSTED');
            $table->foreignId('journal_id')->nullable()->constrained('fin_journals')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cash_transactions');
        Schema::dropIfExists('cash_accounts');
        Schema::dropIfExists('sal_service_labor');
        Schema::dropIfExists('sal_service_material_usage');
        Schema::dropIfExists('sal_service_orders');
        Schema::dropIfExists('sal_invoice_lines');
        Schema::dropIfExists('sal_invoices');
        Schema::dropIfExists('pur_invoice_lines');
        Schema::dropIfExists('pur_invoices');
        Schema::dropIfExists('fin_journal_lines');
        Schema::dropIfExists('fin_journals');
        Schema::dropIfExists('fin_fiscal_periods');
        Schema::dropIfExists('inv_stock_movements');
        Schema::dropIfExists('inv_stock_balances');
        Schema::dropIfExists('mst_warehouses');
        Schema::dropIfExists('mst_partners');
        Schema::dropIfExists('mst_service_rates');
        Schema::dropIfExists('mst_bom_lines');
        Schema::dropIfExists('mst_boms');
        Schema::dropIfExists('mst_items');
        Schema::dropIfExists('mst_item_categories');
        Schema::dropIfExists('mst_uoms');
        Schema::dropIfExists('mst_coa');
        Schema::dropIfExists('mst_business_units');
        Schema::dropIfExists('sys_audit_logs');
        Schema::dropIfExists('sys_role_permission');
        Schema::dropIfExists('sys_role_user');
        Schema::dropIfExists('sys_permissions');
        Schema::dropIfExists('sys_roles');
        Schema::dropIfExists('sys_users');
    }
};
