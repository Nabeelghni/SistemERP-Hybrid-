<?php

namespace App\Modules\Finance\Services;

use Illuminate\Support\Facades\DB;
use Exception;

class JournalService
{
    /**
     * Post a balanced double-entry journal with strict D=K enforcement,
     * requires_bu validation, open period verification, and idempotency.
     */
    public function createJournal(array $payload): int
    {
        return DB::transaction(function () use ($payload) {
            // 1. Period verification
            $period = DB::table('fin_fiscal_periods')->where('id', $payload['period_id'])->first();
            if (!$period) {
                throw new Exception("Periode fiskal tidak ditemukan.");
            }
            if ($period->status === 'CLOSED') {
                throw new Exception("Periode fiskal {$period->year}-{$period->month} telah DITUTUP. Transaksi ditolak.");
            }

            // 2. Idempotency validation (source_type, source_id, event)
            $exists = DB::table('fin_journals')
                ->where('source_type', $payload['source_type'])
                ->where('source_id', $payload['source_id'])
                ->where('event', $payload['event'])
                ->where('status', 'POSTED')
                ->exists();

            if ($exists) {
                throw new Exception("Jurnal untuk {$payload['source_type']} #{$payload['source_id']} ({$payload['event']}) sudah pernah diposting.");
            }

            // 3. Line-level validation
            $totalDebit = 0.0;
            $totalCredit = 0.0;
            $validatedLines = [];

            foreach ($payload['lines'] as $index => $line) {
                $account = DB::table('mst_coa')->where('id', $line['account_id'])->first();
                if (!$account) {
                    throw new Exception("Akun CoA ID {$line['account_id']} tidak valid.");
                }
                if (!$account->is_postable) {
                    throw new Exception("Akun {$account->code} - {$account->name} adalah akun induk dan tidak dapat diposting.");
                }
                if ($account->requires_bu && empty($line['business_unit_id'])) {
                    throw new Exception("Akun {$account->code} mewajibkan dimensi Business Unit (MATERIAL / SERVICE / COMMON). Baris #" . ($index + 1));
                }

                $debit = round((float) ($line['debit'] ?? 0), 2);
                $credit = round((float) ($line['credit'] ?? 0), 2);

                if ($debit > 0 && $credit > 0) {
                    throw new Exception("Baris #" . ($index + 1) . " tidak boleh memiliki nilai Debit dan Kredit sekaligus.");
                }
                if ($debit == 0 && $credit == 0) {
                    throw new Exception("Baris #" . ($index + 1) . " harus memiliki nilai Debit atau Kredit.");
                }

                $totalDebit += $debit;
                $totalCredit += $credit;

                $validatedLines[] = [
                    'line_no' => $index + 1,
                    'account_id' => $line['account_id'],
                    'business_unit_id' => $line['business_unit_id'] ?? null,
                    'partner_id' => $line['partner_id'] ?? null,
                    'debit' => $debit,
                    'credit' => $credit,
                    'memo' => $line['memo'] ?? null,
                ];
            }

            // 4. Debit === Credit validation
            if (abs($totalDebit - $totalCredit) > 0.001) {
                throw new Exception("Jurnal tidak seimbang! Total Debit: {$totalDebit}, Total Kredit: {$totalCredit}");
            }

            $journalNo = $payload['journal_no'] ?? ('JRN-' . date('Ym') . '-' . str_pad(DB::table('fin_journals')->count() + 1, 4, '0', STR_PAD_LEFT));
            $now = now();

            $journalId = DB::table('fin_journals')->insertGetId([
                'journal_no' => $journalNo,
                'journal_date' => $payload['journal_date'],
                'period_id' => $payload['period_id'],
                'source_type' => $payload['source_type'],
                'source_id' => $payload['source_id'],
                'event' => $payload['event'],
                'description' => $payload['description'],
                'total_debit' => $totalDebit,
                'total_credit' => $totalCredit,
                'status' => 'POSTED',
                'posted_by' => $payload['posted_by'] ?? 'System',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            foreach ($validatedLines as $vl) {
                DB::table('fin_journal_lines')->insert([
                    'journal_id' => $journalId,
                    'line_no' => $vl['line_no'],
                    'account_id' => $vl['account_id'],
                    'business_unit_id' => $vl['business_unit_id'],
                    'partner_id' => $vl['partner_id'],
                    'debit' => $vl['debit'],
                    'credit' => $vl['credit'],
                    'memo' => $vl['memo'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            return $journalId;
        });
    }

    /**
     * Create an exact reversal journal (jurnal pembalik) when voiding transactions.
     */
    public function reverseJournal(int $originalJournalId, string $reason, string $postedBy): int
    {
        return DB::transaction(function () use ($originalJournalId, $reason, $postedBy) {
            $original = DB::table('fin_journals')->where('id', $originalJournalId)->first();
            if (!$original) {
                throw new Exception("Jurnal asal tidak ditemukan.");
            }
            if ($original->status === 'REVERSED') {
                throw new Exception("Jurnal ini telah dibalik sebelumnya.");
            }

            $lines = DB::table('fin_journal_lines')->where('journal_id', $originalJournalId)->get();
            $now = now();

            $reversalId = DB::table('fin_journals')->insertGetId([
                'journal_no' => 'REV-' . $original->journal_no,
                'journal_date' => date('Y-m-d'),
                'period_id' => $original->period_id,
                'source_type' => $original->source_type,
                'source_id' => $original->source_id,
                'event' => 'VOID_REVERSAL',
                'description' => "Pembalik {$original->journal_no}: {$reason}",
                'total_debit' => $original->total_credit,
                'total_credit' => $original->total_debit,
                'status' => 'POSTED',
                'reversal_of_id' => $originalJournalId,
                'posted_by' => $postedBy,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            foreach ($lines as $l) {
                DB::table('fin_journal_lines')->insert([
                    'journal_id' => $reversalId,
                    'line_no' => $l->line_no,
                    'account_id' => $l->account_id,
                    'business_unit_id' => $l->business_unit_id,
                    'partner_id' => $l->partner_id,
                    'debit' => $l->credit, // Flipped
                    'credit' => $l->debit, // Flipped
                    'memo' => "[REVERSAL] {$l->memo}",
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            DB::table('fin_journals')->where('id', $originalJournalId)->update([
                'status' => 'REVERSED',
                'updated_at' => $now,
            ]);

            return $reversalId;
        });
    }
}
