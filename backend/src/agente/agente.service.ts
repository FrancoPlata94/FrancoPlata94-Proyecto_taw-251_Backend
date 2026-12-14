import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InventarioService } from '../inventario/inventario.service';

/**
 * Punto 20 (opcional): asistente de reposición.
 * Le pasa a Claude el estado real del inventario y responde preguntas del encargado.
 * Sin ANTHROPIC_API_KEY responde con una regla simple para que la demo siempre funcione.
 */
@Injectable()
export class AgenteService {
  private readonly log = new Logger(AgenteService.name);
  constructor(private inventario: InventarioService, private config: ConfigService) {}

  async consultar(pregunta: string) {
    const { stockBajo, porVencer } = await this.inventario.alertas();
    const clave = this.config.get<string>('ANTHROPIC_API_KEY');
    if (!clave) return { respuesta: this.respuestaSimple(stockBajo, porVencer), origen: 'reglas' };

    const contexto = `Stock bajo: ${JSON.stringify(stockBajo)}\nLotes por vencer o vencidos: ${JSON.stringify(porVencer)}`;
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({
          model: this.config.get('ANTHROPIC_MODEL') ?? 'claude-sonnet-5-5',
          max_tokens: 600,
          system: 'Eres un asistente de una farmacia en Bolivia. Responde en español, breve y práctico, usando solo los datos del inventario que se te dan. Prioriza lo vencido y lo urgente.',
          messages: [{ role: 'user', content: `${contexto}\n\nPregunta: ${pregunta}` }],
        }),
      });
      const datos: any = await r.json();
      if (!r.ok) throw new Error(datos?.error?.message ?? `HTTP ${r.status}`);
      return { respuesta: datos.content?.[0]?.text ?? '', origen: 'claude' };
    } catch (e) {
      this.log.error(`Falló la consulta al agente: ${e}`);
      return { respuesta: this.respuestaSimple(stockBajo, porVencer), origen: 'reglas' };
    }
  }

  private respuestaSimple(stockBajo: { nombre: string; stock: number }[], porVencer: { producto: string; dias: number; vencido: boolean }[]) {
    const reponer = stockBajo.map(p => `${p.nombre} (quedan ${p.stock})`).join(', ') || 'ninguno';
    const vencen = porVencer.map(l => `${l.producto} (${l.vencido ? 'vencido' : `${l.dias} días`})`).join(', ') || 'ninguno';
    return `Reponer: ${reponer}. Revisar vencimientos: ${vencen}.`;
  }
}
