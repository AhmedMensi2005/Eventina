# Shared chart components

`LineChart`, `BarList`, `DonutChart`, `GroupedBarChart`, `ColumnChart` and `KpiCard` only draw what they receive. They
make no API calls and contain no wording of their own: pass every text through props,
already formatted (dates included). Put your section title, filters and card around
the charts.

## LineChart

One series, in the order given, with a y axis and up to 7 x labels.

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `data` | `{ label: string; value: number }[]` | yes | The points |
| `ariaLabel` | `string` | yes | What the chart shows |
| `emptyMessage` | `string` | yes | Written over the axes when no value is above 0 |
| `labelHeading` | `string` | yes | Column title of the screen reader table |
| `valueHeading` | `string` | yes | Column title of the screen reader table |
| `formatValue` | `(value: number) => string` | no | How to write a value |

## BarList

Horizontal bars: label, bar, value.

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `items` | `{ id: string; label: string; value: number }[]` | yes | One bar each; `id` must be unique |
| `ariaLabel` | `string` | yes | What the list shows |
| `emptyMessage` | `string` | yes | Shown when `items` is empty; `""` shows nothing |
| `max` | `number` | no | Value of a full bar; default: the largest value |
| `minRows` | `number` | no | Pads the list with empty "—" rows up to this number |
| `formatValue` | `(value: number) => string` | no | How to write a value |
| `color` | `string` | no | CSS colour of the bars; default: the primary colour |
| `compact` | `boolean` | no | Thin bars with short labels on the left |

## DonutChart

A ring with a total in the middle and a legend underneath.

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `segments` | `{ id, label, value, color, displayValue }[]` | yes | `value` sizes the arc, `displayValue` is written in the legend, `color` is a CSS colour such as `var(--color-primary)` |
| `ariaLabel` | `string` | yes | Read instead of the ring |
| `centerValue` | `string` | yes | Large text in the middle |
| `centerLabel` | `string` | yes | Small text under it |
| `swatchBorder` | `boolean` | no | Border around the legend squares, for very light colours |

## GroupedBarChart

Two vertical bars side by side for each group, with a legend and a caption above.

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `groups` | `{ id, label, caption, values: [number, number] }[]` | yes | One group each; `caption` is written above the bars |
| `series` | `[{ label, color }, { label, color }]` | yes | Name and colour of the two bars |
| `ariaLabel` | `string` | yes | What the chart shows |
| `labelHeading` | `string` | yes | Column title of the screen reader table |
| `minGroups` | `number` | no | Pads the chart with empty "—" groups up to this number |

## ColumnChart

One vertical column per item. The largest is darker; no numbers are written when all are 0.

| Prop | Type | Required | Meaning |
|---|---|---|---|
| `items` | `{ id: string; label: string; value: number }[]` | yes | One column each |
| `ariaLabel` | `string` | yes | What the chart shows |

## KpiCard (`../KpiCard/KpiCard`)

| Prop | Type | Required |
|---|---|---|
| `label` | `string` | yes |
| `value` | `number \| string` | yes |
| `hint` | `string` | no |

## Special values

- No data: `LineChart` draws the axes without a line, `BarList` shows `emptyMessage`
  (after the `minRows` empty rows), `DonutChart` draws a plain ring.
- A single point: one centred dot.
- Negative or invalid numbers are drawn as 0.

## Example

```tsx
import KpiCard from "@/components/shared/KpiCard/KpiCard";
import LineChart from "@/components/shared/charts/LineChart/LineChart";
import BarList from "@/components/shared/charts/BarList/BarList";
import DonutChart from "@/components/shared/charts/DonutChart/DonutChart";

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

      <DonutChart
        segments={[
          { id: "web", label: "Web", value: 70, displayValue: "70%", color: "var(--color-primary)" },
          { id: "app", label: "App", value: 30, displayValue: "30%", color: "var(--color-accent)" },
        ]}
        ariaLabel="Visits by source: web 70%, app 30%"
        centerValue="1280"
        centerLabel="visits"
      />
    </>
  );
}
```
