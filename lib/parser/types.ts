export type Txn = {
  date: string; description: string;
  amount: number;            // positive = debit, negative = credit
  kind: "purchase"|"refund"|"payment"|"fee"|"interest";
  currency?: string;         // set for international spends
};
export type ParsedStatement = {
  issuer: string; last4: string;
  statementDate: string; dueDate: string;
  totalDue: number; minDue: number; creditLimit: number|null;
  opening: number; finance: number; txns: Txn[];
  rewards: { opening:number; earned:number; redeemed:number;
             expired:number|null; closing:number;
             expiringSoon:string|null };   // null = not on statement
  source: "sample"|"parsed";
};
export interface StatementParser {
  parse(file: File, password?: string): Promise<ParsedStatement>;
}
