import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MainNavModule } from './types/idurarErp';
import { usePageEntrance, useMicroInteractions } from './motion/useErpMotion';
import { useIdurarErp, agingReportDate } from './store/hybridErpStore';
import { todayIso } from './utils/dateUtils';
import { displaySymbol, setDisplayRate, useForexExchangeRates } from './utils/currencyUtils';
import { GlassSidebar } from './components/hybrid/GlassSidebar';
import { GlassHeader } from './components/hybrid/GlassHeader';
import { AutoSaveToast } from './components/hybrid/AutoSaveToast';
import { ErpAssistantBot } from './components/hybrid/ErpAssistantBot';
import { ModernDashboard } from './components/idurar/ModernDashboard';
import { GeneralLedgerView } from './components/idurar/GeneralLedgerView';
import { ReceivablesView } from './components/idurar/ReceivablesView';
import { PayablesView } from './components/idurar/PayablesView';
import { CashBankView } from './components/idurar/CashBankView';
import { FixedAssetsView } from './components/idurar/FixedAssetsView';
import { PeriodCloseView } from './components/idurar/PeriodCloseView';
import { ProcurementView } from './components/hybrid/ProcurementView';
import { SalesModuleView } from './components/hybrid/SalesModuleView';
import { DatabaseView } from './components/hybrid/DatabaseView';
import { CustomizationHub } from './components/idurar/CustomizationHub';
import { AccessAdmin } from './components/auth/AccessAdmin';
import { ProfileView } from './components/auth/ProfileView';
import { AuditLogView } from './components/auth/AuditLogView';
import { ProductsView } from './components/hybrid/ProductsView';
import { SearchRecord } from './components/hybrid/SearchPalette';
import { ROLE_LABEL, canUseEmail, normalizeRole } from './auth/access';
import { LoginView } from './components/auth/LoginView';
import { DialogHost } from './components/common/DialogHost';
import { SystemGuideView } from './components/guide/SystemGuideView';
import { stockOnHand } from './store/productCatalog';

const NAV_MODULES: MainNavModule[] = ['dashboard', 'gl', 'ap', 'ar', 'cb', 'procure', 'sales', 'guide', 'settings', 'database', 'produk', 'access', 'profile', 'audit'];
const SUBMENU_MODULES: MainNavModule[] = ['gl', 'ap', 'ar', 'cb', 'procure', 'sales', 'produk'];

export default function App() {
  // Continuous 1-Hour Realtime Forex Synchronization Hook
  useForexExchangeRates();

  const {
    activeModule,
    setActiveModule,
    activeSubmenu,
    setActiveSubmenu,
    activePeriodId,
    setActivePeriodId,
    activePeriod,
    currencySymbol,
    setCurrencySymbol,
    autoSaveStatus,
    lastAutoSavedAt,
    glassStyle,
    setGlassStyle,
    fontSize,
    setFontSize,
    language,
    setLanguage,
    dateFormat,
    setDateFormat,
    isDarkMode,
    setIsDarkMode,
    canvasMode,
    setCanvasMode,
    glassLevel,
    setGlassLevel,
    accounts,
    saveAccount,
    passwordResets,
    requestPasswordReset,
    resetPasswordToDefault,
    setAccountActive,
    roleAccess,
    saveRoleAccess,
    branding,
    setBranding,
    enabledModules,
    setEnabledModules,
    businessPrefs,
    setBusinessPrefs,
    workflowPrefs,
    setWorkflowPrefs,
    waGroups,
    channelMessages,
    markChannelRead,
    auditLog,
    setAuditActor,
    storageError,
    dismissStorageError,
    products,
    stockAdjustments,
    saveProduct,
    setProductStatus,
    deleteProduct,
    adjustStock,
    coa,
    periods,
    partners,
    invoices,
    quotes,
    salesOrders,
    purchaseRequisitions,
    workOrders,
    purchaseOrders,
    purchaseInvoices,
    journals,
    cashBankTxs,
    cashAdvances,
    bankReconciliations,
    budgets,
    dashboardStats,
    agingAR,
    agingAP,
    createJournalEntry,
    closePeriod,
    reopenPeriod,
    addNextPeriod,
    postApDebitNote,
    postArCreditNote,
    revalueFx,
    runDepreciation,
    writeOffAsset,
    addFixedAsset,
    toggleReconcile,
    fixedAssets,
    fxItems,
    createSalesOrder,
    deliverSalesOrder,
    createSalesInvoice,
    invoiceSalesOrder,
    receiveInvoicePayment,
    payPurchaseInvoice,
    receivePurchaseOrder,
    billPurchaseOrder,
    createDirectBill,
    cancelSalesInvoice,
    cancelPurchaseBill,
    reverseJournal,
    createCashBankTransaction,
    createPurchaseRequisition,
    decidePurchaseRequisition,
    createPoFromRequisition,
    saveJournalTemplate,
    deleteJournalTemplate,
    scheduleRecurringJournal,
    stopRecurringJournal,
    runRecurringJournals,
    journalTemplates,
    recurringJournals,
    createWorkOrder,
    downloadDatabaseSql,
    downloadJsonBackup,
    restoreFromJson,
    resetToFactoryDefaults,
  } = useIdurarErp();

  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = localStorage.getItem('hybrid_auth_session') || sessionStorage.getItem('hybrid_auth_session');
    return !!saved;
  });

  const [currentUser, setCurrentUser] = useState<{ username: string; role: string; name: string; division?: string }>(() => {
    const saved = localStorage.getItem('hybrid_auth_session') || sessionStorage.getItem('hybrid_auth_session');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return {
      username: 'admin',
      name: 'Nabeel Ghani',
      role: 'admin',
      division: 'Finance',
    };
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const role = normalizeRole(currentUser.role);

  useEffect(() => {
    const px = fontSize === 'small' ? '13px' : fontSize === 'large' ? '16px' : '14px';
    document.documentElement.style.fontSize = px;
    const liquid = canvasMode === 'liquid';
    document.documentElement.style.setProperty('--brand', liquid ? '#ecfdf5' : (branding.primaryColor || '#059669'));
    document.documentElement.style.setProperty('--glass-level', String(Math.min(100, Math.max(1, glassLevel))));
    document.documentElement.dataset.glass = glassStyle;
    document.documentElement.dataset.canvas = canvasMode;
    document.documentElement.classList.remove('theme-dark');
    document.title = branding.titleText || 'HYBRID ERP';
    setAuditActor({ username: currentUser.username, name: currentUser.name, role });
  }, [fontSize, branding.primaryColor, branding.titleText, canvasMode, glassLevel, glassStyle, currentUser.username, currentUser.name, role, setAuditActor]);

  useEffect(() => {
    const code = businessPrefs.reportingCurrency || 'IDR';
    const rate = Number(businessPrefs.reportingRate) || 1;
    setDisplayRate(code, rate);
    setCurrencySymbol(displaySymbol(code));
  }, [businessPrefs.reportingCurrency, businessPrefs.reportingRate, setCurrencySymbol]);

  const division = currentUser.division || accounts.find((item) => item.username === currentUser.username)?.division || 'Finance';
  const baseNav = role === 'developer' ? ['dashboard', 'transaksi', 'laporan', 'produk', 'settings', 'guide', 'access'] : (roleAccess[role] || []);
  const allowedNav = Array.from(new Set([...baseNav, 'settings', 'profile', ...(role === 'admin' ? ['audit'] : [])]));
  const packageIds = role === 'developer' ? ['dashboard', 'gl', 'ar', 'ap', 'cb', 'produk', 'procure', 'sales'] : enabledModules;

  const searchRecords = useMemo<SearchRecord[]>(() => {
    const menus: SearchRecord[] = [
      { id: 'menu-gl', label: 'Jurnal Umum', detail: 'General ledger', category: 'Menu', module: 'gl', submenu: 'gl-general' },
      { id: 'menu-ar', label: 'Faktur Penjualan', detail: 'Piutang', category: 'Menu', module: 'ar', submenu: 'ar-invoices' },
      { id: 'menu-ap', label: 'Tagihan Pemasok', detail: 'Hutang', category: 'Menu', module: 'ap', submenu: 'ap-invoices' },
      { id: 'menu-cb', label: 'Kas & Bank', detail: 'Mutasi kas', category: 'Menu', module: 'cb', submenu: 'cb-transactions' },
      { id: 'menu-produk', label: 'Produk', detail: 'Katalog dan stok', category: 'Menu', module: 'produk', submenu: 'produk-material' },
      { id: 'menu-settings', label: 'Pengaturan', detail: 'Tampilan dan cadangan', category: 'Menu', module: 'settings', submenu: 'display' },
    ];
    return [
      ...menus,
      ...products.map((item) => ({ id: `prd-${item.id}`, label: item.name, detail: item.sku, category: 'Produk', module: 'produk', submenu: item.item_type === 'SERVICE' ? 'produk-jasa' : 'produk-material' })),
      ...partners.map((item) => ({ id: `partner-${item.id}`, label: item.name, detail: item.type, category: item.type === 'VENDOR' ? 'Pemasok' : 'Pelanggan', module: item.type === 'VENDOR' ? 'ap' : 'ar', submenu: item.type === 'VENDOR' ? 'ap-invoices' : 'ar-invoices' })),
      ...invoices.map((item) => ({ id: `inv-${item.id}`, label: item.number, detail: item.client_name, category: 'Faktur', module: 'ar', submenu: 'ar-invoices' })),
      ...purchaseInvoices.map((item) => ({ id: `bill-${item.id}`, label: item.number, detail: item.vendor_name, category: 'Tagihan', module: 'ap', submenu: 'ap-invoices' })),
      ...journals.map((item) => ({ id: `jv-${item.id}`, label: item.journal_number, detail: item.description, category: 'Jurnal', module: 'gl', submenu: 'gl-general' })),
    ];
  }, [products, partners, invoices, purchaseInvoices, journals]);

  const notifications = useMemo<SearchRecord[]>(() => {
    const today = new Date().toISOString().slice(0, 10);
    const due = invoices
      .filter((item) => item.due_amount > 0 && item.due_date <= today)
      .map((item) => ({
        id: `due-${item.id}`,
        label: `Piutang ${item.number}`,
        detail: `${item.client_name} · jatuh tempo ${item.due_date}`,
        category: 'Piutang',
        module: 'ar',
        submenu: 'ar-invoices',
      }));
    const posted = journals.slice(0, 3).map((item) => ({
      id: `note-${item.id}`,
      label: item.journal_number,
      detail: item.description,
      category: 'Jurnal',
      module: 'gl',
      submenu: 'gl-general',
    }));
    const resets = role === 'superadmin'
      ? passwordResets.filter((item) => item.status === 'OPEN').map((item) => ({
          id: `reset-${item.username}`,
          label: `Reset kata sandi ${item.username}`,
          detail: `${item.name} (${item.username}) meminta pemulihan. Atur ke default hanya mengembalikan kata sandi. Username tidak berubah.`,
          category: 'Akses',
          module: 'access',
          submenu: 'accounts',
          actionLabel: 'Atur ke default',
        }))
      : [];
    return [...resets, ...due, ...posted];
  }, [invoices, journals, passwordResets, role]);

  const copilotBooks = useMemo(() => {
    const sources = { invoices, quotes, salesOrders, purchaseRequisitions, purchaseOrders, purchaseInvoices };
    return {
      periodName: activePeriod?.name || 'Open period',
      currency: currencySymbol,
      openInvoices: invoices.filter((item) => item.due_amount > 0).length,
      invoiceDue: invoices.reduce((sum, item) => sum + item.due_amount, 0),
      billDue: purchaseInvoices.reduce((sum, item) => sum + (item.due_amount || 0), 0),
      journals: journals.length,
      products: products.length,
      cash: coa.filter((item) => item.code.startsWith('1-11') || item.code.startsWith('1-12')).reduce((sum, item) => sum + item.balance, 0),
      invoices: invoices.map((item) => ({ number: item.number, party: item.client_name, date: item.date, due: item.due_amount, total: item.total, status: item.status })),
      bills: purchaseInvoices.map((item) => ({ number: item.number, party: item.vendor_name, date: item.date, due: item.due_amount || 0, total: item.total, status: item.status })),
      journalRows: journals.map((item) => ({ number: item.journal_number, date: item.date, description: item.description, total: item.total_debit })),
      productRows: products.map((item) => ({
        name: item.name,
        sku: item.sku,
        kind: item.item_type,
        stock: stockOnHand(item, sources, stockAdjustments),
        sell: item.sell_price,
      })),
      assetRows: fixedAssets.map((item) => ({
        code: item.code,
        name: item.name,
        nbv: item.cost - item.accum_depreciation,
        status: item.status,
      })),
      accountRows: coa.filter((item) => Math.abs(item.balance) > 0).map((item) => ({ code: item.code, name: item.name, balance: item.balance })),
    };
  }, [activePeriod?.name, currencySymbol, invoices, purchaseInvoices, journals, products, quotes, salesOrders, purchaseRequisitions, purchaseOrders, stockAdjustments, fixedAssets, coa]);

  const handleLoginSuccess = (user: { username: string; role: string; name: string; division: string }) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    setActiveModule('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('hybrid_auth_session');
    sessionStorage.removeItem('hybrid_auth_session');
    setIsAuthenticated(false);
  };

  // Deep links and the browser Back button: #m-<module>[--<submenu>] (plain hash, works inside an artifact frame too).
  useEffect(() => {
    const read = () => {
      const m = /^#m-([a-z]+)(?:--([a-z0-9-]+))?$/.exec(window.location.hash);
      if (!m || !NAV_MODULES.includes(m[1] as MainNavModule)) return;
      setActiveModule(m[1] as MainNavModule);
      if (m[2]) setActiveSubmenu(m[2]);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const routeSynced = useRef(false);
  useEffect(() => {
    if (!isAuthenticated) return;
    // First pass: a deep link in the address bar wins over the default state; the read effect applies it.
    if (!routeSynced.current) {
      routeSynced.current = true;
      if (/^#m-[a-z]+/.test(window.location.hash)) return;
    }
    const hash = `#m-${activeModule}${SUBMENU_MODULES.includes(activeModule) && activeSubmenu ? `--${activeSubmenu}` : ''}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }, [activeModule, activeSubmenu, isAuthenticated]);

  const handleNavigate = (mod: string, subId?: string) => {
    setActiveModule(mod as any);
    if (subId) {
      setActiveSubmenu(subId);
    }
    setIsMobileSidebarOpen(false);
  };

  // If user is not authenticated, render Login Gate
  const shellRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  usePageEntrance(mainRef, `${isAuthenticated}:${activeModule}:${activeSubmenu}`);
  useMicroInteractions(shellRef, String(isAuthenticated));

  if (!isAuthenticated) {
    return (
      <LoginView
        accounts={accounts}
        onLoginSuccess={handleLoginSuccess}
        onForgotPassword={requestPasswordReset}
        companyName={branding.footerText || 'PT HYBRID ENTERPRISE NUSANTARA'}
      />
    );
  }

  return (
    <div ref={shellRef} className="min-h-screen bg-apple-canvas text-slate-900 font-sans antialiased selection:bg-emerald-600 selection:text-white flex flex-row relative overflow-x-hidden">
      
      {/* Dynamic Ambient Background Blooming Gradients strictly matched to Apple Liquid Glass */}
      <div className="fixed -top-24 right-[10%] w-[580px] h-[580px] bg-gradient-to-br from-emerald-200/40 via-teal-200/35 to-sky-200/25 rounded-full blur-[140px] pointer-events-none z-0 animate-pulse duration-1000" />
      <div className="fixed top-[35%] -left-32 w-[520px] h-[520px] bg-gradient-to-tr from-teal-200/35 via-cyan-100/30 to-emerald-100/20 rounded-full blur-[130px] pointer-events-none z-0" />
      <div className="fixed -bottom-28 left-[30%] w-[560px] h-[560px] bg-gradient-to-tr from-sky-200/35 via-emerald-100/30 to-transparent rounded-full blur-[150px] pointer-events-none z-0" />

      {/* 1. Left Glass Sidebar (Desktop sticky & Mobile responsive drawer) */}
      <GlassSidebar
        activeModule={activeModule}
        activeSubmenu={activeSubmenu}
        onNavigate={handleNavigate}
        currentUser={{ ...currentUser, role: ROLE_LABEL[role] }}
        isDark={isDarkMode}
        onSetTheme={setIsDarkMode}
        mobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        allowedIds={allowedNav}
        enabledModules={packageIds}
        onLogout={handleLogout}
        appName={branding.appName}
        logoUrl={branding.logoDataUrl}
        periods={periods}
        activePeriodId={activePeriodId}
        onPeriodChange={setActivePeriodId}
        onManagePeriods={() => handleNavigate('gl', 'gl-periods')}
      />

      {/* 2. Main Executive Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto min-h-screen relative z-10">
        
        {/* Apple Liquid Glass Top Header strictly matched to Image 4 */}
        <GlassHeader
          currentModule={activeModule}
          activeSubmenu={activeSubmenu}
          records={searchRecords}
          notifications={notifications}
          onNavigate={handleNavigate}
          onNoticeAction={(id) => {
            if (id.startsWith('reset-')) resetPasswordToDefault(id.slice(6));
          }}
          currentUser={currentUser}
          onToggleMobileMenu={() => setIsMobileSidebarOpen((prev) => !prev)}
          showEmail={canUseEmail(role)}
          division={division}
          waGroups={waGroups}
          channelMessages={channelMessages}
          onReadChannel={markChannelRead}
          periods={periods}
          activePeriodId={activePeriodId}
          onPeriodChange={setActivePeriodId}
          currencySymbol={currencySymbol}
          onSelectCurrency={setCurrencySymbol}
        />

        {/* View Router */}
        <DialogHost />
        <main ref={mainRef} className="flex-1 min-w-0 overflow-x-hidden pb-16">
          {activeModule === 'dashboard' && (
            <ModernDashboard
              currencySymbol={currencySymbol}
              invoices={invoices}
              purchaseInvoices={purchaseInvoices}
              purchaseRequisitions={purchaseRequisitions}
              salesOrders={salesOrders}
              partners={partners}
              journals={journals}
              cashBankTxs={cashBankTxs}
              glassStyle={glassStyle}
              onSelectGlassStyle={setGlassStyle}
              onNavigate={handleNavigate}
              activeSubmenu={activeSubmenu}
              currentUser={{
                username: currentUser.username,
                name: currentUser.name,
                role: 'Sistem Manajemen Bisnis Anda',
              }}
            />
          )}

          {activeModule === 'gl' && activeSubmenu === 'fa-register' && (
            <FixedAssetsView
              assets={fixedAssets}
              currencySymbol={currencySymbol}
              onDepreciate={runDepreciation}
              onWriteOff={writeOffAsset}
              onAdd={addFixedAsset}
            />
          )}

          {activeModule === 'gl' && activeSubmenu === 'gl-periods' && (
            <PeriodCloseView
              periods={periods}
              journals={journals}
              cashBankTxs={cashBankTxs}
              fixedAssets={fixedAssets}
              canManage={role === 'admin' || role === 'superadmin' || role === 'developer'}
              onClose={closePeriod}
              onReopen={reopenPeriod}
              onAddNext={addNextPeriod}
            />
          )}

          {activeModule === 'gl' && activeSubmenu !== 'fa-register' && activeSubmenu !== 'gl-periods' && (
            <GeneralLedgerView
              coa={coa}
              journals={journals}
              activePeriod={activePeriod}
              periods={periods}
              currencySymbol={currencySymbol}
              activeSubmenu={activeSubmenu}
              budgets={budgets}
              onCreateJournal={createJournalEntry}
              onReverseJournal={reverseJournal}
              journalTemplates={journalTemplates}
              recurringJournals={recurringJournals}
              onSaveTemplate={saveJournalTemplate}
              onDeleteTemplate={deleteJournalTemplate}
              onScheduleRecurring={scheduleRecurringJournal}
              onStopRecurring={stopRecurringJournal}
              onRunRecurring={runRecurringJournals}
              reportingCurrency={businessPrefs.reportingCurrency}
              reportingRate={businessPrefs.reportingRate}
            />
          )}

          {activeModule === 'ap' && (
            <PayablesView
              activeSubmenu={activeSubmenu}
              purchaseInvoices={purchaseInvoices}
              purchaseOrders={purchaseOrders}
              partners={partners}
              agingAP={agingAP}
              currencySymbol={currencySymbol}
              onPayBill={payPurchaseInvoice}
              onCancelBill={cancelPurchaseBill}
              journals={journals}
              cashBankTxs={cashBankTxs}
              coa={coa}
              taxRate={businessPrefs.taxRate}
              paymentTermDays={businessPrefs.paymentTermDays}
              onCreateDirectBill={createDirectBill}
              fxItems={fxItems}
              onPostDebitNote={postApDebitNote}
              onRevalueFx={revalueFx}
              reportDate={agingReportDate(activePeriod, todayIso())}
            />
          )}

          {activeModule === 'ar' && (
            <ReceivablesView
              products={products}
              taxRate={businessPrefs.taxRate}
              activeSubmenu={activeSubmenu}
              invoices={invoices}
              partners={partners}
              agingAR={agingAR}
              currencySymbol={currencySymbol}
              onCreateInvoice={createSalesInvoice}
              onReceivePayment={receiveInvoicePayment}
              onCancelInvoice={cancelSalesInvoice}
              journals={journals}
              cashBankTxs={cashBankTxs}
              fxItems={fxItems}
              onPostCreditNote={postArCreditNote}
              onRevalueFx={revalueFx}
              reportDate={agingReportDate(activePeriod, todayIso())}
            />
          )}

          {activeModule === 'cb' && (
            <CashBankView
              activeSubmenu={activeSubmenu}
              journals={journals}
              cashBankTxs={cashBankTxs}
              cashAdvances={cashAdvances}
              bankReconciliations={bankReconciliations}
              coa={coa}
              currencySymbol={currencySymbol}
              onCreateTransaction={createCashBankTransaction}
              onToggleReconcile={toggleReconcile}
            />
          )}

          {activeModule === 'procure' && (
            <ProcurementView
              activeSubmenu={activeSubmenu}
              purchaseOrders={purchaseOrders}
              purchaseRequisitions={purchaseRequisitions}
              workOrders={workOrders}
              partners={partners}
              currencySymbol={currencySymbol}
              onCreatePR={createPurchaseRequisition}
              onCreateWO={createWorkOrder}
              taxRate={businessPrefs.taxRate}
              paymentTermDays={businessPrefs.paymentTermDays}
              onReceivePO={receivePurchaseOrder}
              onBillPO={billPurchaseOrder}
              purchaseInvoices={purchaseInvoices}
              products={products}
              onDecidePR={decidePurchaseRequisition}
              onCreatePoFromPR={createPoFromRequisition}
            />
          )}

          {activeModule === 'sales' && (
            <SalesModuleView
              activeSubmenu={activeSubmenu}
              products={products}
              salesOrders={salesOrders}
              quotes={quotes}
              partners={partners}
              currencySymbol={currencySymbol}
              onCreateSalesOrder={createSalesOrder}
              onDeliverOrder={deliverSalesOrder}
              onInvoiceOrder={invoiceSalesOrder}
              invoices={invoices}
            />
          )}

          {activeModule === 'guide' && (
            <SystemGuideView
              activeSubmenu={activeSubmenu}
              currencySymbol={currencySymbol}
            />
          )}

          {activeModule === 'produk' && (
            <ProductsView
              products={products}
              stockAdjustments={stockAdjustments}
              sources={{ invoices, quotes, salesOrders, purchaseRequisitions, purchaseOrders, purchaseInvoices }}
              currencySymbol={currencySymbol}
              activeSubmenu={activeSubmenu}
              storageError={storageError}
              onDismissError={dismissStorageError}
              onSave={saveProduct}
              onSetStatus={setProductStatus}
              onDelete={deleteProduct}
              onAdjust={adjustStock}
            />
          )}

          {activeModule === 'settings' && (
            <CustomizationHub
              role={role}
              account={accounts.find((item) => item.username === currentUser.username)}
              onLogout={handleLogout}
              onSaveAccount={(next) => {
                const result = saveAccount(next);
                if (result.ok) {
                  const session = { ...currentUser, name: next.name, division: next.division };
                  setCurrentUser(session);
                  const raw = JSON.stringify(session);
                  if (localStorage.getItem('hybrid_auth_session')) localStorage.setItem('hybrid_auth_session', raw);
                  if (sessionStorage.getItem('hybrid_auth_session')) sessionStorage.setItem('hybrid_auth_session', raw);
                }
                return result;
              }}
              branding={branding}
              onBranding={setBranding}
              enabledModules={enabledModules}
              onEnabledModules={setEnabledModules}
              business={businessPrefs}
              onBusiness={setBusinessPrefs}
              workflow={workflowPrefs}
              onWorkflow={setWorkflowPrefs}
              glassStyle={glassStyle}
              onGlassStyle={setGlassStyle}
              canvasMode={canvasMode}
              onCanvasMode={setCanvasMode}
              glassLevel={glassLevel}
              onGlassLevel={setGlassLevel}
              fontSize={fontSize}
              onFontSize={setFontSize}
              onDownloadSql={downloadDatabaseSql}
              onDownloadJson={downloadJsonBackup}
              onRestoreJson={restoreFromJson}
            />
          )}

          {activeModule === 'access' && allowedNav.includes('access') && (
            <AccessAdmin
              actorRole={role}
              accounts={accounts}
              roleAccess={roleAccess}
              onSaveAccount={saveAccount}
              onToggleAccount={setAccountActive}
              onSaveAccess={saveRoleAccess}
            />
          )}

          {activeModule === 'profile' && (
            <div className="px-4 sm:px-6 lg:px-8">
              <ProfileView
                account={accounts.find((item) => item.username === currentUser.username)}
                onSave={(next) => {
                  const result = saveAccount(next);
                  if (result.ok) {
                    const session = { ...currentUser, name: next.name, division: next.division };
                    setCurrentUser(session);
                    const raw = JSON.stringify(session);
                    if (localStorage.getItem('hybrid_auth_session')) localStorage.setItem('hybrid_auth_session', raw);
                    if (sessionStorage.getItem('hybrid_auth_session')) sessionStorage.setItem('hybrid_auth_session', raw);
                  }
                  return result;
                }}
              />
            </div>
          )}

          {activeModule === 'audit' && role === 'admin' && (
            <div className="px-4 sm:px-6 lg:px-8">
              <AuditLogView events={auditLog} />
            </div>
          )}

          {!['dashboard', 'gl', 'ap', 'ar', 'cb', 'procure', 'sales', 'guide', 'settings', 'database', 'produk', 'access', 'profile', 'audit'].includes(activeModule) && (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-bold text-slate-800">Modul ini belum terhubung.</p>
              <button type="button" onClick={() => handleNavigate('dashboard')} className="mt-3 px-3 py-2 rounded-xl glass-apple-active text-xs font-bold cursor-pointer">Kembali ke dashboard</button>
            </div>
          )}

          {activeModule === 'database' && (
            <DatabaseView
              activeSubmenu={activeSubmenu}
              dataSummary={{
                coaCount: coa.length,
                periodsCount: periods.length,
                partnersCount: partners.length,
                invoicesCount: invoices.length,
                salesOrdersCount: salesOrders.length,
                purchaseOrdersCount: purchaseOrders.length,
                purchaseInvoicesCount: purchaseInvoices.length,
                journalsCount: journals.length,
                cashBankCount: cashBankTxs.length,
              }}
              onDownloadSql={downloadDatabaseSql}
              onDownloadJson={downloadJsonBackup}
              onRestoreJson={restoreFromJson}
              onResetFactory={resetToFactoryDefaults}
            />
          )}
        </main>
      </div>

      {/* Floating Dynamic Auto-Save Pill Toast (Only appears on mutations, not permanently sticky) */}
      <AutoSaveToast
        status={autoSaveStatus}
        lastSavedAt={lastAutoSavedAt}
      />

      {/* Interactive AI ERP Assistant Bot */}
      <ErpAssistantBot
        onNavigate={handleNavigate}
        currencySymbol={currencySymbol}
        companyName={branding.footerText}
        context={copilotBooks}
      />

    </div>
  );
}
