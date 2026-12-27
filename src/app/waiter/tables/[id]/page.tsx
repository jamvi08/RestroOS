import { LangProvider } from "@/i18n/client";
import { requireWaiterPage } from "@/lib/waiter-session";
import { WaiterTable } from "@/components/waiter/WaiterTable";

export default async function WaiterTablePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pay?: string }> }) {
  const [{ id }, { pay }] = await Promise.all([params, searchParams]);
  const { currency, lang } = await requireWaiterPage();
  return (
    <LangProvider lang={lang}>
      <WaiterTable tableId={id} currency={currency} startPaying={pay === "1"} />
    </LangProvider>
  );
}
