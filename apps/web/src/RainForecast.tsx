import { useId } from "react";

import type { RainForecast as Forecast } from "./forecast";
import { fmtDayMonth, fmtNumber, rainDayTime } from "./format";

interface RainForecastProps {
  readonly forecast: Forecast;
}

export function RainForecast({ forecast }: RainForecastProps) {
  const titleId = useId();
  return (
    <section className="recharges" aria-labelledby={titleId}>
      <h4 id={titleId}>Previsão de chuva e de enchimento nos próximos 7 dias</h4>
      {forecast.days.length === 0 ? (
        <p className="muted small">Sem previsão disponível para a região.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col" className="num">
                  Chuva prevista
                </th>
                <th scope="col" className="num">
                  Deve encher
                </th>
              </tr>
            </thead>
            <tbody>
              {forecast.days.map((d) => (
                <tr key={d.date}>
                  <td>{fmtDayMonth(rainDayTime(d.date))}</td>
                  <td className="num">{fmtNumber(d.mm)} mm</td>
                  <td className="num">{d.gainM3 === null ? <span className="muted">sem base</span> : `+${fmtNumber(Math.round(d.gainM3))} m³`}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td className="num">{fmtNumber(forecast.totalMm)} mm</td>
                <td className="num">{forecast.totalGainM3 === null ? "—" : `+${fmtNumber(Math.round(forecast.totalGainM3))} m³`}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {forecast.m3PerMm === null ? (
        <p className="muted small">O enchimento por milímetro ainda não pôde ser estimado: é preciso ao menos uma recarga registrada entre duas análises com chuva no período.</p>
      ) : (
        <p className="muted small">Base: cerca de {fmtNumber(Math.round(forecast.m3PerMm))} m³ por mm de chuva, pelo total das recargas já observadas neste reservatório.</p>
      )}
    </section>
  );
}
