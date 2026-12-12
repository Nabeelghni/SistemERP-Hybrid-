import { StockBalance, StockMovement, MovementType } from '../types/erp';

export interface MovingAverageResult {
  newQty: number;
  newAvgCost: number;
  totalValue: number;
}

export class InventoryService {
  /**
   * Calculates new moving average cost on stock receipt:
   * avg_cost_baru = (qty_lama * avg_cost_lama + qty_masuk * harga_masuk_bersih) / (qty_lama + qty_masuk)
   */
  static calculateMovingAverage(
    oldQty: number,
    oldAvgCost: number,
    inQty: number,
    netUnitCost: number
  ): MovingAverageResult {
    if (inQty <= 0) {
      throw new Error('Kuantitas masuk harus lebih besar dari 0');
    }

    const currentQty = Math.max(0, oldQty);
    const totalQty = currentQty + inQty;

    if (totalQty === 0) {
      return { newQty: 0, newAvgCost: 0, totalValue: 0 };
    }

    const oldValue = currentQty * oldAvgCost;
    const incomingValue = inQty * netUnitCost;
    const newTotalValue = oldValue + incomingValue;
    const newAvgCost = Number((newTotalValue / totalQty).toFixed(4));

    return {
      newQty: totalQty,
      newAvgCost,
      totalValue: Number((totalQty * newAvgCost).toFixed(2)),
    };
  }

  /**
   * Process incoming stock (Purchase Invoice or Opening Stock)
   */
  static receiveStock(
    currentBalance: StockBalance | undefined,
    itemId: string,
    warehouseId: string,
    qtyIn: number,
    netUnitCost: number,
    sourceType: string,
    sourceId: string,
    movementType: MovementType = 'PURCHASE_IN'
  ): { updatedBalance: StockBalance; movement: StockMovement } {
    const oldQty = currentBalance ? currentBalance.qtyOnHand : 0;
    const oldAvgCost = currentBalance ? currentBalance.avgCost : 0;

    const calc = this.calculateMovingAverage(oldQty, oldAvgCost, qtyIn, netUnitCost);
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const updatedBalance: StockBalance = {
      itemId,
      warehouseId,
      qtyOnHand: calc.newQty,
      avgCost: calc.newAvgCost,
      totalValue: calc.totalValue,
      updatedAt: now,
    };

    const movement: StockMovement = {
      id: 'mov-' + Math.random().toString(36).substring(2, 9),
      itemId,
      warehouseId,
      movementDate: now,
      movementType,
      qtyIn,
      qtyOut: 0,
      unitCost: netUnitCost,
      totalCost: Number((qtyIn * netUnitCost).toFixed(2)),
      qtyAfter: calc.newQty,
      avgCostAfter: calc.newAvgCost,
      sourceType,
      sourceId,
    };

    return { updatedBalance, movement };
  }

  /**
   * Process outgoing stock (Sales Invoice or BOM Service Consumption)
   * Unit cost remains current avg_cost; avg_cost does NOT change on outbound.
   */
  static issueStock(
    currentBalance: StockBalance | undefined,
    itemId: string,
    warehouseId: string,
    qtyOut: number,
    sourceType: string,
    sourceId: string,
    movementType: MovementType = 'SALE_OUT',
    allowNegative: boolean = false
  ): { updatedBalance: StockBalance; movement: StockMovement; unitCogs: number; totalCogs: number } {
    if (qtyOut <= 0) {
      throw new Error('Kuantitas keluar harus lebih besar dari 0');
    }

    const availableQty = currentBalance ? currentBalance.qtyOnHand : 0;
    const currentAvgCost = currentBalance ? currentBalance.avgCost : 0;

    if (!allowNegative && availableQty < qtyOut) {
      throw new Error(
        `Stok tidak mencukupi untuk item ${itemId}. Tersedia: ${availableQty}, Diminta: ${qtyOut}`
      );
    }

    const newQty = availableQty - qtyOut;
    const totalCogs = Number((qtyOut * currentAvgCost).toFixed(2));
    const newTotalValue = Number((newQty * currentAvgCost).toFixed(2));
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const updatedBalance: StockBalance = {
      itemId,
      warehouseId,
      qtyOnHand: newQty,
      avgCost: currentAvgCost, // Unchanged
      totalValue: newTotalValue,
      updatedAt: now,
    };

    const movement: StockMovement = {
      id: 'mov-' + Math.random().toString(36).substring(2, 9),
      itemId,
      warehouseId,
      movementDate: now,
      movementType,
      qtyIn: 0,
      qtyOut,
      unitCost: currentAvgCost,
      totalCost: totalCogs,
      qtyAfter: newQty,
      avgCostAfter: currentAvgCost,
      sourceType,
      sourceId,
    };

    return { updatedBalance, movement, unitCogs: currentAvgCost, totalCogs };
  }
}
