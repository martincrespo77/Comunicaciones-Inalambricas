import { useState } from 'react';
import { Badge, Panel } from '../../components/ui';
import { CELLULAR_GENERATIONS, GENERATIONS_SOURCE_DOC, GSM_NODES, type GsmNodeId } from '../../data/unit3Scenarios';

/** Inspector interactivo de la arquitectura GSM (MS, BSS, NSS) y cuadro de generaciones 1G–5G. */
export function GsmInspector() {
  const [selected, setSelected] = useState<GsmNodeId>('hlr');
  const node = GSM_NODES.find((n) => n.id === selected) ?? GSM_NODES[0];
  return (
    <Panel title="Inspector de arquitectura GSM" subtitle="Elegí un nodo para ver su rol, interfaz y datos que maneja">
      <div role="group" aria-label="Nodos de la red GSM" className="flex flex-wrap gap-1">
        {GSM_NODES.map((n) => (
          <button
            key={n.id}
            type="button"
            aria-pressed={selected === n.id}
            onClick={() => setSelected(n.id)}
            className={`rounded-md border px-2 py-1 text-xs font-medium ${
              selected === n.id ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100' : 'border-c3-edge text-slate-300 hover:border-cyan-500/50'
            }`}
          >
            {n.name}
          </button>
        ))}
      </div>
      {node && (
        <section aria-live="polite" aria-label={`Detalle del nodo ${node.name}`} className="mt-3 rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-sm" data-testid="gsm-node-detail">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-100">
            {node.name} — {node.fullName} <Badge tone="cyan">{node.subsystem}</Badge>
          </p>
          <p className="mt-1 text-xs text-slate-400">Interfaz: {node.interfaceLabel}</p>
          <p className="mt-2 text-slate-200">{node.role}</p>
          <ul className="mt-2 list-inside list-disc text-xs text-slate-300">
            {node.keyData.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-xs">
          <caption className="mb-1 text-left text-sm font-medium text-slate-200">Generaciones de telefonía móvil 1G → 5G</caption>
          <thead className="text-slate-400">
            <tr>
              <th scope="col" className="py-1 pr-2">Gen.</th>
              <th scope="col" className="py-1 pr-2">Tecnologías</th>
              <th scope="col" className="py-1 pr-2">Acceso</th>
              <th scope="col" className="py-1 pr-2">Modulación</th>
              <th scope="col" className="py-1 pr-2">Velocidad pico</th>
              <th scope="col" className="py-1">Arquitectura clave</th>
            </tr>
          </thead>
          <tbody className="text-slate-200">
            {CELLULAR_GENERATIONS.map((g) => (
              <tr key={g.generation} className="border-t border-c3-edge/60 align-top">
                <th scope="row" className="py-1 pr-2 font-mono text-cyan-300">{g.generation}</th>
                <td className="py-1 pr-2">{g.technologies}</td>
                <td className="py-1 pr-2">{g.access}</td>
                <td className="py-1 pr-2">{g.modulation}</td>
                <td className="py-1 pr-2">{g.peakRate}</td>
                <td className="py-1">{g.architecture}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-slate-500">Fuente: {GENERATIONS_SOURCE_DOC}</p>
      </div>
    </Panel>
  );
}
