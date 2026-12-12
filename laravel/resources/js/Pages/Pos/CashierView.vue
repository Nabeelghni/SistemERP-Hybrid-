<script setup>
import { ref, computed } from 'vue';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  CreditCard,
  Banknote,
  Sparkles,
  Package,
  Calendar
} from 'lucide-vue-next';

const props = defineProps({
  items: { type: Array, required: true },
  partners: { type: Array, required: true },
  stockBalances: { type: Array, required: true },
});

const emit = defineEmits(['checkout', 'view-receipt']);

const selectedCustomerId = ref(props.partners[0]?.id || '');
const transactionDate = ref(new Date().toISOString().split('T')[0]);
const activeTab = ref('ALL');
const searchQuery = ref('');
const cart = ref([]);
const paymentMethod = ref('CASH');
const cashTendered = ref('');
const errorMessage = ref(null);

const stockMap = computed(() => {
  const map = new Map();
  props.stockBalances.forEach((s) => map.set(s.item_id, s.qty_on_hand));
  return map;
});

const filteredItems = computed(() => {
  return props.items
    .filter((it) => it.is_active)
    .filter((it) => {
      if (activeTab.value === 'MATERIAL') return it.type === 'MATERIAL';
      if (activeTab.value === 'SERVICE') return it.type === 'SERVICE';
      return true;
    })
    .filter((it) => {
      const q = searchQuery.value.toLowerCase();
      return (
        it.name.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q)
      );
    });
});

const addToCart = (item) => {
  errorMessage.value = null;
  const existing = cart.value.find((c) => c.item.id === item.id);
  if (existing) {
    if (item.type === 'MATERIAL') {
      const available = stockMap.value.get(item.id) || 0;
      if (existing.qty + 1 > available) {
        errorMessage.value = `Stok tidak mencukupi untuk ${item.name}.`;
        return;
      }
    }
    existing.qty += 1;
  } else {
    if (item.type === 'MATERIAL') {
      const available = stockMap.value.get(item.id) || 0;
      if (available <= 0) {
        errorMessage.value = `Stok barang ${item.name} habis.`;
        return;
      }
    }
    cart.value.push({ item, qty: 1 });
  }
};

const updateQty = (itemId, delta) => {
  errorMessage.value = null;
  const itemIndex = cart.value.findIndex((c) => c.item.id === itemId);
  if (itemIndex < 0) return;

  const current = cart.value[itemIndex];
  const newQty = current.qty + delta;

  if (newQty <= 0) {
    cart.value.splice(itemIndex, 1);
    return;
  }

  if (current.item.type === 'MATERIAL') {
    const available = stockMap.value.get(current.item.id) || 0;
    if (newQty > available) {
      errorMessage.value = `Stok tidak mencukupi. Tersedia: ${available}`;
      return;
    }
  }

  current.qty = newQty;
};

const totalAmount = computed(() => {
  return cart.value.reduce((sum, c) => sum + c.qty * c.item.sell_price, 0);
});

const totalQty = computed(() => {
  return cart.value.reduce((sum, c) => sum + c.qty, 0);
});

const changeDue = computed(() => {
  if (paymentMethod.value === 'CASH' && cashTendered.value) {
    return Math.max(0, parseFloat(cashTendered.value) - totalAmount.value);
  }
  return 0;
});

const handleCheckout = () => {
  if (cart.value.length === 0) {
    errorMessage.value = 'Keranjang kasir masih kosong.';
    return;
  }
  emit('checkout', {
    customer_id: selectedCustomerId.value,
    payment_method: paymentMethod.value,
    invoice_date: transactionDate.value,
    lines: cart.value.map((c) => ({
      item_id: c.item.id,
      qty: c.qty,
      unit_price: c.item.sell_price,
    })),
  });
  cart.value = [];
  cashTendered.value = '';
};
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6 max-w-7xl mx-auto font-sans">
    <!-- LEFT: Catalog Section (7 cols) -->
    <div class="lg:col-span-7 space-y-4">
      <div class="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-base font-semibold text-zinc-900 tracking-tight">Katalog POS Kasir</h2>
          <p class="text-xs text-zinc-500">Pilih barang material atau paket jasa sanitasi</p>
        </div>

        <div class="flex bg-zinc-100 p-1 rounded-xl text-xs font-medium">
          <button
            @click="activeTab = 'ALL'"
            :class="activeTab === 'ALL' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-500'"
            class="px-3 py-1.5 rounded-lg transition-all"
          >
            Semua
          </button>
          <button
            @click="activeTab = 'MATERIAL'"
            :class="activeTab === 'MATERIAL' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-500'"
            class="px-3 py-1.5 rounded-lg transition-all"
          >
            Material
          </button>
          <button
            @click="activeTab = 'SERVICE'"
            :class="activeTab === 'SERVICE' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-500'"
            class="px-3 py-1.5 rounded-lg transition-all"
          >
            Jasa Pest
          </button>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="relative">
        <Search class="absolute left-3.5 top-3 w-4 h-4 text-zinc-400" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari item berdasarkan SKU atau nama..."
          class="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-zinc-200/80 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
        />
      </div>

      <!-- Catalog Cards Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          @click="addToCart(item)"
          class="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs hover:border-zinc-400 cursor-pointer flex flex-col justify-between transition-all"
        >
          <div>
            <div class="flex justify-between items-start">
              <span class="text-[11px] font-mono text-zinc-400 uppercase">{{ item.sku }}</span>
              <span
                class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                :class="item.type === 'MATERIAL' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'"
              >
                {{ item.type === 'MATERIAL' ? 'Material' : 'Jasa' }}
              </span>
            </div>
            <h3 class="font-semibold text-zinc-900 text-sm mt-1">{{ item.name }}</h3>
          </div>

          <div class="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between">
            <div>
              <span class="text-xs text-zinc-400">Harga:</span>
              <p className="text-sm font-semibold text-zinc-900">
                Rp {{ item.sell_price.toLocaleString('id-ID') }}
              </p>
            </div>
            <span
              v-if="item.type === 'MATERIAL'"
              class="text-xs font-medium px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700"
            >
              Stok: {{ stockMap.get(item.id) || 0 }} {{ item.uom }}
            </span>
            <span v-else class="text-xs font-medium text-emerald-600 flex items-center gap-1">
              <Sparkles class="w-3 h-3" /> Siap Jadwal
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- RIGHT: Cart & 5-Step Checkout (5 cols) -->
    <div class="lg:col-span-5 bg-white rounded-2xl p-5 border border-zinc-200/80 shadow-xs flex flex-col justify-between space-y-4">
      <div class="space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-zinc-100">
          <div class="flex items-center gap-2">
            <ShoppingCart class="w-5 h-5 text-zinc-900" />
            <h2 class="font-semibold text-zinc-900 text-base">Faktur Kasir</h2>
          </div>
          <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
            {{ totalQty }} item
          </span>
        </div>

        <!-- 1. Customer & Date -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="block text-xs font-medium text-zinc-600 mb-1">1. Pelanggan</label>
            <select
              v-model="selectedCustomerId"
              class="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-medium text-zinc-900"
            >
              <option v-for="c in partners" :key="c.id" :value="c.id">
                {{ c.code }} — {{ c.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-zinc-600 mb-1 flex items-center gap-1">
              <Calendar class="w-3.5 h-3.5 text-zinc-500" />
              Tanggal Transaksi & Jurnal
            </label>
            <input
              type="date"
              v-model="transactionDate"
              class="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-medium text-zinc-900"
            />
          </div>
        </div>

        <!-- Cart Items -->
        <div class="space-y-2 max-h-[220px] overflow-y-auto">
          <div v-if="cart.length === 0" class="py-10 text-center text-zinc-400 text-xs">
            Keranjang masih kosong.
          </div>
          <div
            v-for="c in cart"
            :key="c.item.id"
            class="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-200/60"
          >
            <div class="min-w-0 flex-1 pr-2">
              <p class="text-xs font-semibold text-zinc-900 truncate">{{ c.item.name }}</p>
              <p class="text-[11px] text-zinc-500">
                Rp {{ c.item.sell_price.toLocaleString('id-ID') }} × {{ c.qty }}
              </p>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                @click="updateQty(c.item.id, -1)"
                class="p-1 rounded-lg bg-white border border-zinc-200 text-zinc-600"
              >
                <Minus class="w-3.5 h-3.5" />
              </button>
              <span class="w-6 text-center text-xs font-semibold text-zinc-900">{{ c.qty }}</span>
              <button
                @click="updateQty(c.item.id, 1)"
                class="p-1 rounded-lg bg-white border border-zinc-200 text-zinc-600"
              >
                <Plus class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <!-- 2. Payment Method -->
        <div>
          <label class="block text-xs font-medium text-zinc-600 mb-1">2. Metode Pembayaran</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              @click="paymentMethod = 'CASH'"
              :class="paymentMethod === 'CASH' ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-700 border-zinc-200'"
              class="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-medium"
            >
              <Banknote class="w-4 h-4" /> Tunai / Lunas
            </button>
            <button
              type="button"
              @click="paymentMethod = 'CREDIT'"
              :class="paymentMethod === 'CREDIT' ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-700 border-zinc-200'"
              class="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-medium"
            >
              <CreditCard class="w-4 h-4" /> Kredit (Piutang)
            </button>
          </div>
        </div>

        <!-- Cash tendered -->
        <div v-if="paymentMethod === 'CASH'">
          <label class="block text-xs font-medium text-zinc-600 mb-1">Uang Diterima (Rp)</label>
          <input
            v-model="cashTendered"
            type="number"
            class="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-semibold text-zinc-900"
          />
          <div v-if="changeDue > 0" class="text-xs text-emerald-600 font-medium mt-1">
            Kembalian: Rp {{ changeDue.toLocaleString('id-ID') }}
          </div>
        </div>

        <div v-if="errorMessage" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {{ errorMessage }}
        </div>
      </div>

      <!-- Checkout Footer -->
      <div class="pt-3 border-t border-zinc-100 space-y-3">
        <div class="flex justify-between text-base font-bold text-zinc-900">
          <span>Total Tagihan:</span>
          <span>Rp {{ totalAmount.toLocaleString('id-ID') }}</span>
        </div>
        <button
          @click="handleCheckout"
          :disabled="cart.length === 0"
          class="w-full py-3 px-4 rounded-xl bg-zinc-950 text-white font-semibold text-sm hover:bg-zinc-800 disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <CheckCircle2 class="w-4 h-4" /> Proses Transaksi
        </button>
      </div>
    </div>
  </div>
</template>
