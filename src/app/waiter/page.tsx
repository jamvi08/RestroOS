import { LangProvider } from "@/i18n/client";
import { requireWaiterPage } from "@/lib/waiter-session";
import { WaiterBoard } from "@/components/waiter/WaiterBoard";

export default async function WaiterPage() {
  const { header, currency, lang } = await requireWaiterPage();
  return (
    <LangProvider lang={lang}>
      <WaiterBoard header={header} currency={currency} />
    </LangProvider>
  );
}
