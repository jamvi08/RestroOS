import { LangProvider } from "@/i18n/client";
import { requireWaiterPage } from "@/lib/waiter-session";
import { WaiterTable } from "@/components/waiter/WaiterTable";

export default async function WaiterTablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { currency, lang } = await requireWaiterPage();
  return (
    <LangProvider lang={lang}>
      <WaiterTable tableId={id} currency={currency} />
    </LangProvider>
  );
}
