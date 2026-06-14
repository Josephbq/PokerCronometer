# ♠ PokerTimer — Temporizador Doble

Temporizador doble minimalista para partidas de póker. Dos cronómetros independientes (general y de turno) con extensión de tiempo, sonidos de alerta y diseño responsive.

---

## Características

- **Temporizador General (Minutos)** — Cuenta regresiva configurable en minutos y segundos. Se reinicia automáticamente al llegar a 0.
- **Temporizador de Turno (Segundos)** — Cuenta regresiva circular con anillo de progreso. Se reinicia automáticamente al llegar a 0.
- **Extensión de Tiempo** — Botón `+Xs` para agregar segundos extra al temporizador de turno.
- **Pausa Sincronizada** — Al pausar cualquiera de los dos, ambos se pausan. Al reanudar, ambos arrancan.
- **Reset con Auto-Start** — Al resetear el temporizador de turno, arranca de nuevo automáticamente.
- **Alertas Sonoras** — Beeps de advertencia en los últimos 5 segundos y alarma al finalizar (Web Audio API nativa, sin archivos externos).
- **Diseño Responsive** — Se ve grande y claro en móvil, tablet y desktop.

---

## Configuración Inicial

Al abrir la app se solicitan 3 parámetros:

| Parámetro | Descripción | Valor por defecto |
|---|---|---|
| Temporizador General | Minutos y segundos del reloj principal | 25 min 0 seg |
| Temporizador de Turno | Segundos por turno | 25 seg |
| Tiempo Extra | Segundos que añade el botón de extensión | 15 seg |

---

## Tecnologías

- HTML5 / CSS3 / JavaScript vanilla
- Web Audio API para síntesis de sonido
- Google Fonts (Outfit + Inter)
- Sin dependencias de frameworks

---

## Ejecución Local

```bash
npx serve .
```

Abrir `http://localhost:3000` en el navegador.

---

## Licencia

© 2026 PokerTimer
