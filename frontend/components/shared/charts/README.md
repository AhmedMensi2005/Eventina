# Shared chart components

`LineChart`, `BarList` and `KpiCard` only draw what they receive. They make no API
calls and contain no wording of their own: pass every text through props, already
formatted (dates included). Put your section title and card around the charts.

## LineChart

One series, in the order given.

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `data` | `{ label: string; value: number }[]` | yes | The points |
| `ariaLabel` | `string` | yes | What the chart shows |
| `emptyMessage` | `string` | yes | Shown when `data` is empty |
| `labelHeading` | `string` | yes | Column title of the screen reader table |
| `valueHeading` | `string` | yes | Column title of the screen reader table |
| `formatValue` | `(value: number) => string` | no | How to write a value |

## BarList

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `items` | `{ id: string; label: string; value: number }[]` | yes | One bar each; `id` must be unique |
| `ariaLabel` | `string` | yes | What the list shows |
| `emptyMessage` | `string` | yes | Shown when `items` is empty |
| `max` | `number` | no | Value of a full bar; default: the largest value |
| `formatValue` | `(value: number) => string` | no | How to write a value |

## KpiCard (`../KpiCard/KpiCard`)

| Prop | Type | Required |
|---|---|---|
| `label` | `string` | yes |
| `value` | `number \| string` | yes |
| `hint` | `string` | no |

## Special values

- Empty list: `emptyMessage` is shown.
- A single point: one centred dot.
- All zero: a flat line at the bottom, or empty bars showing 0.
- Negative or invalid numbers are drawn as 0.

## Example

```tsx
import KpiCard from "@/components/shared/KpiCard/KpiCard";
import LineChart from "@/components/shared/charts/LineChart/LineChart";
import BarList from "@/components/shared/charts/BarList/BarList";

export default function Example() {
  return (
    <>
      <KpiCard label="Visits" value={1280} hint="last 7 days" />

      <LineChart
        data={[{ label: "Mon", value: 12 }, { label: "Tue", value: 30 }]}
        ariaLabel="Visits per day"
        emptyMessage="No visits yet."
        labelHeading="Day"
        valueHeading="Visits"
      />

      <BarList
        items={[{ id: "web", label: "Web", value: 70 }, { id: "app", label: "App", value: 30 }]}
        max={100}
        ariaLabel="Visits by source"
        emptyMessage="No data."
        formatValue={(value) => `${value}%`}
      />
    </>
  );
}
```
