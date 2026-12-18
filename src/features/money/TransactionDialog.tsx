import { useState } from "react";
import type { Transaction, TxType } from "@/domain/money";
import { useAction, useMoney } from "@/hooks/data";
import { Button, Dialog, Field, Input, SegmentedControl } from "@/components/ui/primitives";
import { categoryName, parseAmount, useToday } from "@/features/shared";
import { cn } from "@/lib/cn";
import { defineMessages } from "@/i18n/core";
import { useMessages } from "@/i18n/react";
import { common, errorText } from "@/i18n/common";

export const txMessages = defineMessages({
  en: {
    add: "Add entry",
    edit: "Edit entry",
    type: "Type",
    expense: "Spending",
    income: "Income",
    amount: "Amount",
    category: "Category",
    note: "Note",
    notePlaceholder: "Bubble tea with Mai",
    date: "Date",
  },
  vi: {
    add: "Thêm khoản",
    edit: "Sửa khoản",
    type: "Loại",
    expense: "Chi tiêu",
    income: "Thu nhập",
    amount: "Số tiền",
    category: "Danh mục",
    note: "Ghi chú",
    notePlaceholder: "Trà sữa với Mai",
    date: "Ngày",
  },
});

/** Add or edit one spending/income entry. */
export function TransactionDialog({
  open,
  onOpenChange,
  editing = null,
  initialType = "expense",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: Transaction | null;
  initialType?: TxType;
}) {
  const t = useMessages(txMessages);
  const c = useMessages(common);
  const today = useToday();
  const { data: money } = useMoney();
  const [type, setType] = useState<TxType>(editing?.type ?? initialType);
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? "");
  const [note, setNote] = useState(editing?.note ?? "");
  const [date, setDate] = useState(editing?.date ?? today);
  const save = useAction(
    (
      r,
      input: {
        id: string | null;
        type: TxType;
        amount: number;
        categoryId: string;
        note: string;
        date: string;
      },
    ) =>
      input.id
        ? r.money.updateTransaction(input.id, input)
        : r.money.addTransaction(input).then(() => undefined),
    ["money"],
  );

  const categories = (money?.categories ?? []).filter(
    (cat) => cat.type === type && (!cat.archived || cat.id === categoryId),
  );
  const selected = categories.some((cat) => cat.id === categoryId)
    ? categoryId
    : (categories[0]?.id ?? "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={editing ? t.edit : t.add}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(
            {
              id: editing?.id ?? null,
              type,
              amount: parseAmount(amount),
              categoryId: selected,
              note,
              date,
            },
            { onSuccess: () => onOpenChange(false) },
          );
        }}
      >
        <SegmentedControl
          label={t.type}
          stretch
          value={type}
          onChange={setType}
          options={[
            { value: "expense", label: t.expense },
            { value: "income", label: t.income },
          ]}
        />
        <Field label={t.amount}>
          <Input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="120000"
            autoFocus
            className="text-lg font-bold"
          />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-text-secondary">{t.category}</span>
          <div
            role="radiogroup"
            aria-label={t.category}
            className="grid grid-cols-3 gap-1.5 sm:grid-cols-4"
          >
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="radio"
                aria-checked={selected === cat.id}
                onClick={() => setCategoryId(cat.id)}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] font-medium",
                  selected === cat.id ? "chip-active" : "chip text-text-secondary",
                )}
              >
                <span className="text-lg" aria-hidden="true">
                  {cat.emoji}
                </span>
                <span className="w-full truncate text-center">{categoryName(cat)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.note}>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.notePlaceholder}
              maxLength={200}
            />
          </Field>
          <Field label={t.date}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        {save.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(save.error)}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button onClick={() => onOpenChange(false)}>{c.actions.cancel}</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? c.actions.saving : c.actions.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
