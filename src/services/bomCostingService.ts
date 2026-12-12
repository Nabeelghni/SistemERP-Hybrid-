import { Bom, Item, StockBalance, ServiceOrder, ServiceMaterialUsage, ServiceLabor } from '../types/erp';

export interface BomCalculationResult {
  materialCost: number;
  laborCost: number;
  overheadCost: number;
  totalCogs: number;
  materialUsage: ServiceMaterialUsage[];
  laborItems: ServiceLabor[];
}

export class BomCostingService {
  /**
   * Calculates BOM recipe costs based on current moving average costs, labor and overhead rates.
   */
  static calculateServiceCost(
    bom: Bom,
    serviceQty: number,
    stockBalances: Map<string, StockBalance>,
    itemsMap: Map<string, Item>,
    servicePrice: number = 0,
    laborHours?: number,
    workerName: string = 'Teknisi Utama'
  ): BomCalculationResult {
    let materialCost = 0;
    const materialUsage: ServiceMaterialUsage[] = [];

    // 1. Calculate Material Usage with Waste %
    for (const line of bom.lines) {
      const stock = stockBalances.get(line.materialItemId);
      const unitCost = stock ? stock.avgCost : 0;
      const bomQty = line.qty * serviceQty;
      const wasteFactor = 1 + line.wastePct / 100;
      const actualQty = Number((bomQty * wasteFactor).toFixed(4));
      const lineCost = Number((actualQty * unitCost).toFixed(2));

      materialCost += lineCost;

      materialUsage.push({
        id: 'smu-' + Math.random().toString(36).substring(2, 9),
        itemId: line.materialItemId,
        bomQty,
        actualQty,
        unitCost,
        totalCost: lineCost,
      });
    }

    // 2. Calculate Labor Cost
    let laborCost = 0;
    const laborItems: ServiceLabor[] = [];

    if (bom.rates.laborMode === 'FLAT') {
      laborCost = bom.rates.laborRate * serviceQty;
      laborItems.push({
        id: 'slb-1',
        workerName,
        hours: 1,
        rate: bom.rates.laborRate,
        amount: laborCost,
      });
    } else {
      const hours = laborHours || 4; // default hours
      laborCost = bom.rates.laborRate * hours;
      laborItems.push({
        id: 'slb-1',
        workerName,
        hours,
        rate: bom.rates.laborRate,
        amount: laborCost,
      });
    }

    // 3. Calculate Overhead Cost
    let overheadCost = 0;
    if (bom.rates.overheadMode === 'FLAT') {
      overheadCost = bom.rates.overheadValue * serviceQty;
    } else if (bom.rates.overheadMode === 'PCT_REVENUE') {
      overheadCost = Number(((servicePrice * serviceQty * bom.rates.overheadValue) / 100).toFixed(2));
    } else if (bom.rates.overheadMode === 'PCT_LABOR') {
      overheadCost = Number(((laborCost * bom.rates.overheadValue) / 100).toFixed(2));
    }

    const totalCogs = Number((materialCost + laborCost + overheadCost).toFixed(2));

    return {
      materialCost: Number(materialCost.toFixed(2)),
      laborCost: Number(laborCost.toFixed(2)),
      overheadCost: Number(overheadCost.toFixed(2)),
      totalCogs,
      materialUsage,
      laborItems,
    };
  }
}
