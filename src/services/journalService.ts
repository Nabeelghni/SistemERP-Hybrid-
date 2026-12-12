import {
  Journal,
  JournalLine,
  ChartOfAccount,
  FiscalPeriod,
  BusinessUnitCode,
} from '../types/erp';

export interface CreateJournalPayload {
  journalNo?: string;
  journalDate: string;
  periodId: string;
  sourceType: string;
  sourceId: string;
  event: string;
  description: string;
  postedBy: string;
  lines: Array<{
    accountId: string;
    businessUnitId?: BusinessUnitCode | null;
    partnerId?: string | null;
    debit: number;
    credit: number;
    memo?: string;
  }>;
}

export class JournalService {
  /**
   * Validates journal integrity and creates balanced immutable journal.
   */
  static createJournal(
    payload: CreateJournalPayload,
    coaMap: Map<string, ChartOfAccount>,
    periods: FiscalPeriod[],
    existingJournals: Journal[]
  ): Journal {
    // 1. Period check
    const period = periods.find((p) => p.id === payload.periodId);
    if (!period) {
      throw new Error(`Periode fiskal "${payload.periodId}" tidak ditemukan.`);
    }
    if (period.status === 'CLOSED') {
      throw new Error(
        `Periode fiskal ${period.year}-${String(period.month).padStart(2, '0')} telah DITUTUP (LOCKED). Transaksi ditolak.`
      );
    }

    // 2. Date within period check
    if (payload.journalDate < period.startDate || payload.journalDate > period.endDate) {
      throw new Error(
        `Tanggal jurnal ${payload.journalDate} berada di luar rentang periode ${period.startDate} s/d ${period.endDate}.`
      );
    }

    // 3. Idempotency check: (sourceType, sourceId, event)
    const duplicate = existingJournals.find(
      (j) =>
        j.sourceType === payload.sourceType &&
        j.sourceId === payload.sourceId &&
        j.event === payload.event &&
        j.status === 'POSTED'
    );
    if (duplicate) {
      throw new Error(
        `Jurnal untuk ${payload.sourceType} #${payload.sourceId} (${payload.event}) sudah pernah diposting (${duplicate.journalNo}).`
      );
    }

    // 4. Validate lines: account existence, postable, requires_bu, debit/credit polarity
    let totalDebit = 0;
    let totalCredit = 0;

    const validatedLines: JournalLine[] = payload.lines.map((l, index) => {
      const coa = coaMap.get(l.accountId);
      if (!coa) {
        throw new Error(`Akun CoA id "${l.accountId}" tidak valid / tidak ditemukan.`);
      }
      if (!coa.isPostable) {
        throw new Error(`Akun "${coa.code} - ${coa.name}" adalah akun induk (header) dan tidak dapat diposting.`);
      }
      if (!coa.isActive) {
        throw new Error(`Akun "${coa.code} - ${coa.name}" sedang berstatus nonaktif.`);
      }

      if (coa.requiresBu && (!l.businessUnitId || l.businessUnitId.trim() === '')) {
        throw new Error(
          `Akun ${coa.code} (${coa.type}) mewajibkan dimensi Business Unit (MATERIAL / SERVICE / COMMON). Baris #${index + 1}`
        );
      }

      const d = Math.round((l.debit || 0) * 100) / 100;
      const c = Math.round((l.credit || 0) * 100) / 100;

      if (d > 0 && c > 0) {
        throw new Error(`Baris #${index + 1} tidak boleh memiliki nilai Debit dan Kredit sekaligus.`);
      }
      if (d === 0 && c === 0) {
        throw new Error(`Baris #${index + 1} harus memiliki nilai Debit atau Kredit.`);
      }

      totalDebit += d;
      totalCredit += c;

      return {
        id: `jl-${Math.random().toString(36).substring(2, 9)}`,
        lineNo: index + 1,
        accountId: l.accountId,
        businessUnitId: l.businessUnitId || null,
        partnerId: l.partnerId || null,
        debit: d,
        credit: c,
        memo: l.memo || '',
      };
    });

    // 5. Total Debit === Total Credit validation
    const diff = Math.abs(totalDebit - totalCredit);
    if (diff > 0.001) {
      throw new Error(
        `Jurnal tidak seimbang (Out of Balance)! Total Debit: Rp ${totalDebit.toLocaleString()}, Total Kredit: Rp ${totalCredit.toLocaleString()}, Selisih: Rp ${diff.toLocaleString()}`
      );
    }

    const journalNo =
      payload.journalNo ||
      `JRN-${payload.journalDate.replace(/-/g, '').substring(0, 6)}-${String(
        existingJournals.length + 1
      ).padStart(4, '0')}`;

    return {
      id: `jrn-${Math.random().toString(36).substring(2, 9)}`,
      journalNo,
      journalDate: payload.journalDate,
      periodId: payload.periodId,
      sourceType: payload.sourceType,
      sourceId: payload.sourceId,
      event: payload.event,
      description: payload.description,
      totalDebit: Number(totalDebit.toFixed(2)),
      totalCredit: Number(totalCredit.toFixed(2)),
      status: 'POSTED',
      postedBy: payload.postedBy,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      lines: validatedLines,
    };
  }

  /**
   * Creates a strict reversal journal (jurnal pembalik) when voiding a document.
   * Flips Debit lines to Credit lines and vice-versa.
   */
  static createReversalJournal(
    originalJournal: Journal,
    voidReason: string,
    postedBy: string,
    reversalDate?: string
  ): Journal {
    if (originalJournal.status === 'REVERSED') {
      throw new Error(`Jurnal ${originalJournal.journalNo} sudah pernah dibalik sebelumnya.`);
    }

    const date = reversalDate || new Date().toISOString().substring(0, 10);

    const reversedLines: JournalLine[] = originalJournal.lines.map((line, idx) => ({
      id: `jl-rev-${Math.random().toString(36).substring(2, 9)}`,
      lineNo: idx + 1,
      accountId: line.accountId,
      businessUnitId: line.businessUnitId,
      partnerId: line.partnerId,
      debit: line.credit, // FLIPPED
      credit: line.debit, // FLIPPED
      memo: `[REVERSAL] ${line.memo || ''}`,
    }));

    return {
      id: `jrn-rev-${Math.random().toString(36).substring(2, 9)}`,
      journalNo: `REV-${originalJournal.journalNo}`,
      journalDate: date,
      periodId: originalJournal.periodId,
      sourceType: originalJournal.sourceType,
      sourceId: originalJournal.sourceId,
      event: 'VOID_REVERSAL',
      description: `Pembalik Jurnal ${originalJournal.journalNo}: ${voidReason}`,
      totalDebit: originalJournal.totalCredit,
      totalCredit: originalJournal.totalDebit,
      status: 'POSTED',
      reversalOfId: originalJournal.id,
      postedBy,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      lines: reversedLines,
    };
  }
}
