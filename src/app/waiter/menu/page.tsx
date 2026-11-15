import { LangProvider } from "@/i18n/client";
import { requireWaiterPage } from "@/lib/waiter-session";
import { WaiterMenu } from "@/components/waiter/WaiterMenu";

export default async function WaiterMenuPage() {
  const { header, currency, lang } = await requireWaiterPage();
  return (
    <LangProvider lang={lang}>
      <WaiterMenu header={header} currency={currency} />
    </LangProvider>
  );
}
