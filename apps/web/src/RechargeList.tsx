import { useId } from "react";

import type { RechargeEvent } from "./api";
import { fmtDayMonth, fmtNumber } from "./format";

interface RechargeListProps {
  /** `rainMm` ausente quando a chuva não pôde ser carregada. */
  readonly events: readonly (RechargeEvent & { readonly rainMm?: number })[];
}

export function RechargeList({ events }: RechargeListProps) {
  const titleId = useId();
  return (
    <section className="recharges" aria-labelledby={titleId}>
      <h4 id={titleId}>Recargas: quanto encheu em cada chuva</h4>
      {events.length === 0 ? (
        <p className="muted small">Nenhuma recarga entre as análises até agora: o volume só caiu ou ficou estável.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Período</th>
                <th scope="col" className="num">
                  Chuva
                </th>
                <th scope="col" className="num">
                  Água ganha
                </th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={`${e.from}-${e.to}`}>
                  <td>
                    {fmtDayMonth(e.from)} a {fmtDayMonth(e.to)}
                  </td>
                  <td className="num">{e.rainMm === undefined ? <span className="muted">sem dado</span> : `${fmtNumber(e.rainMm)} mm`}</td>
                  <td className="num">+{fmtNumber(e.gainedM3)} m³</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
