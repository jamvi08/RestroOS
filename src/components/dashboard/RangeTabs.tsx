import { SegmentedLinks } from "@/components/ui/segmented";

/** Date-range presets as links (?range=…), in one row above everything they filter. */
export function RangeTabs({ options, current, basePath, label }: { options: { value: string; label: string }[]; current: string; basePath: string; label: string }) {
  return <SegmentedLinks label={label} current={current} options={options.map((o) => ({ ...o, href: `${basePath}?range=${o.value}` }))} />;
}

/** Reads ?range= against the allowed values, falling back to the first. */
export function pickRange<T extends string>(raw: string | string[] | undefined, allowed: readonly T[]): T {
  return allowed.includes(raw as T) ? (raw as T) : allowed[0];
}
