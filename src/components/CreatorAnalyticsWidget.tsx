import React, { useMemo } from 'react';
import { BarChart3, BookOpen, CalendarDays } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Novel } from '../types';

interface CreatorAnalyticsWidgetProps {
  novels: Novel[];
}

interface GenreChartDatum {
  genre: string;
  lecturas: number;
  obras: number;
}

interface DailyChaptersDatum {
  isoDate: string;
  fecha: string;
  capitulos: number;
}

const BAR_PALETTE = ['#D4AF37', '#9E2A40', '#C59B27', '#7A1E30', '#E0BE4C', '#5C1624'];

export const CreatorAnalyticsWidget: React.FC<CreatorAnalyticsWidgetProps> = ({ novels }) => {
  const genreData = useMemo<GenreChartDatum[]>(() => {
    const map = new Map<string, { lecturas: number; obras: number }>();

    for (const novel of novels) {
      const cat = novel.category;
      const prev = map.get(cat) ?? { lecturas: 0, obras: 0 };
      const chapterReads = novel.chapters.reduce((sum, ch) => sum + ch.reads, 0);
      const reads = Math.max(novel.readsCount, chapterReads);
      map.set(cat, {
        lecturas: prev.lecturas + reads,
        obras: prev.obras + 1,
      });

      if (novel.isAdult && novel.category !== '+18') {
        const adultPrev = map.get('+18 (Adulto)') ?? { lecturas: 0, obras: 0 };
        map.set('+18 (Adulto)', {
          lecturas: adultPrev.lecturas + reads,
          obras: adultPrev.obras + 1,
        });
      }
    }

    return Array.from(map.entries())
      .map(([genre, stats]) => ({
        genre,
        lecturas: stats.lecturas,
        obras: stats.obras,
      }))
      .sort((a, b) => b.lecturas - a.lecturas);
  }, [novels]);

  const dailyChaptersData = useMemo<DailyChaptersDatum[]>(() => {
    const counts = new Map<string, number>();

    for (const novel of novels) {
      for (const ch of novel.chapters) {
        const dateKey = (ch.publishedAt || novel.publishedAt || '').slice(0, 10);
        if (!dateKey) continue;
        counts.set(dateKey, (counts.get(dateKey) ?? 0) + 1);
      }
    }

    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([isoDate, capitulos]) => {
        const parts = isoDate.split('-');
        const fecha = parts.length === 3 ? `${parts[2]}/${parts[1]}` : isoDate;
        return {
          isoDate,
          fecha,
          capitulos,
        };
      });
  }, [novels]);

  const totalChapters = useMemo(
    () => novels.reduce((sum, n) => sum + n.chapters.length, 0),
    [novels],
  );

  const totalReads = useMemo(
    () => novels.reduce((sum, n) => sum + n.readsCount, 0),
    [novels],
  );

  return (
    <section
      aria-label="Analíticas literarias de Noctabooks"
      className="rounded-2xl border border-[#5C1624] bg-[#140F11] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE6]">
              Pulso Editorial de Noctabooks
            </h3>
            <p className="text-xs text-[#C9BFAF]">
              Lecturas acumuladas por género literario y ritmo diario de publicación de capítulos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-tabular text-[#C9BFAF]">
          <span>
            <strong className="text-[#D4AF37]">{totalReads.toLocaleString('es-ES')}</strong> lecturas totales
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#D4AF37]">{totalChapters}</strong> capítulos publicados
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bar Chart 1: Géneros literarios más leídos */}
        <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5EFE6]">
              <BookOpen className="w-4 h-4 text-[#D4AF37]" />
              <span>Géneros literarios más leídos</span>
            </div>
            <span className="text-[11px] text-[#9C8D80]">Lecturas</span>
          </div>

          <div className="h-56 w-full">
            {genreData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#9C8D80]">
                Sin datos de lecturas aún.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={genreData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid stroke="#251116" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="genre"
                    stroke="#9C8D80"
                    tick={{ fill: '#C9BFAF', fontSize: 11 }}
                    axisLine={{ stroke: '#3B161E' }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#9C8D80"
                    tick={{ fill: '#9C8D80', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val: number) =>
                      val >= 1000 ? `${(val / 1000).toFixed(0)}k` : String(val)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(92, 22, 36, 0.25)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as GenreChartDatum;
                      return (
                        <div className="rounded-lg border border-[#D4AF37]/60 bg-[#140F11] px-3 py-2 text-xs shadow-xl">
                          <p className="font-semibold text-[#D4AF37]">{item.genre}</p>
                          <p className="text-[#F5EFE6] font-mono-tabular mt-0.5">
                            {item.lecturas.toLocaleString('es-ES')} lecturas · {item.obras} obra(s)
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="lecturas" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {genreData.map((entry, idx) => (
                      <Cell
                        key={entry.genre}
                        fill={BAR_PALETTE[idx % BAR_PALETTE.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bar Chart 2: Cantidad total de capítulos publicados diariamente */}
        <div className="rounded-xl border border-[#3B161E] bg-[#0B090A] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5EFE6]">
              <CalendarDays className="w-4 h-4 text-[#D4AF37]" />
              <span>Capítulos publicados diariamente</span>
            </div>
            <span className="text-[11px] text-[#9C8D80]">Por fecha</span>
          </div>

          <div className="h-56 w-full">
            {dailyChaptersData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#9C8D80]">
                Sin capítulos publicados aún.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dailyChaptersData}
                  margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid stroke="#251116" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="fecha"
                    stroke="#9C8D80"
                    tick={{ fill: '#C9BFAF', fontSize: 11 }}
                    axisLine={{ stroke: '#3B161E' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#9C8D80"
                    tick={{ fill: '#9C8D80', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(92, 22, 36, 0.25)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as DailyChaptersDatum;
                      return (
                        <div className="rounded-lg border border-[#D4AF37]/60 bg-[#140F11] px-3 py-2 text-xs shadow-xl">
                          <p className="font-semibold text-[#D4AF37] font-mono-tabular">
                            {item.isoDate}
                          </p>
                          <p className="text-[#F5EFE6] font-mono-tabular mt-0.5">
                            {item.capitulos} capítulo(s) publicado(s)
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="capitulos"
                    fill="#D4AF37"
                    stroke="#5C1624"
                    strokeWidth={1}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
