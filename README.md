# ♣ PokerTimer Premium

Un controlador de tiempos profesional y responsivo para tus partidas de póker de mesa. Diseñado con una interfaz premium de estilo casino oscuro (gradientes metálicos, toques de oro/esmeralda y glassmorphism) y optimizado para funcionar directamente en cualquier navegador o subirse al plan gratuito de Netlify.

## 🚀 Características Principales

*   **Configuración de Niveles Personalizada**: Define el número total de niveles de ciegas (por defecto 14, pero ajustable del 1 al 50) y la duración en minutos de cada nivel.
*   **Temporizador de Turnos**: Ajusta el tiempo de decisión por turno (ej. 25 segundos). Muestra un contador circular dinámico que cambia a color rojo de peligro e inicia una animación de parpadeo cuando restan 5 segundos o menos.
*   **Control e Historial de Manos**:
    *   Muestra el número de mano actual (ej. *Mano #3*) y los turnos jugados en la ronda (ej. *Turnos: 2 de 5*).
    *   **Auto-Pausa de Barajeo**: El reloj del turno se detiene automáticamente cuando todos los jugadores activos completan su turno, reproduciendo un tono especial para que la mesa recoja el bote y baraje sin prisa.
    *   Presionar *"Iniciar Siguiente Mano"* reanuda el tiempo para el siguiente jugador.
*   **Extensiones de Tiempo**: Cada jugador dispone de intentos de extensión (ej. 3 usos). Usar un intento añade tiempo extra al turno actual (ej. +25s) y consume un intento.
*   **Sonidos Nativos Sintetizados (Web Audio API)**:
    *   *Alerta de peligro (5s)*: Pitido corto y sutil cada segundo.
    *   *Final de turno (0s)*: Pitido doble agudo.
    *   *Cambio de nivel*: Campanada ascendente brillante simulando un casino de póker.
    *   *Mano completada*: Arpegio armonioso descendente/ascendente.
    *   *Nota*: No requiere descargar archivos `.mp3` ni `.wav` externos, garantizando funcionamiento 100% offline y sin enlaces rotos de audio.
*   **Gestión de Jugadores en Caliente**: Añade o elimina jugadores iniciales, borra jugadores eliminados en plena partida (ajustando la ronda de turnos automáticamente) o añade jugadores tardíos a mitad de la partida.
*   **Auto-guardado Resiliente (LocalStorage)**: Si se recarga la pestaña o se cierra el navegador por accidente, aparecerá un banner para restaurar la partida con los cronómetros, niveles, intentos y jugadores exactamente en el estado en que quedaron.

---

## 🛠️ Stack Tecnológico

1.  **Estructura (HTML)**: HTML5 semántico y SEO optimizado.
2.  **Estilos (CSS)**: CSS3 Vanilla, variables personalizadas, efectos de desenfoque (`backdrop-filter`) y diseño responsivo para móviles, tablets y PCs.
3.  **Lógica (JavaScript)**: Vanilla JS, Web Audio API y LocalStorage.
4.  **Servidor Local (Vite)**: Utilizado para pruebas de recarga rápida local.

---

## 💻 Instalación y Ejecución Local

Para correr el proyecto localmente necesitas tener instalado Node.js y un gestor de paquetes (preferiblemente `pnpm` o `npm`).

1.  Clona el repositorio o abre el directorio del proyecto en tu terminal.
2.  Instala las dependencias necesarias para el servidor de desarrollo:
    ```bash
    pnpm install
    ```
    *(Si usas npm, ejecuta `npm install`)*.
3.  Inicia el servidor local de desarrollo:
    ```bash
    pnpm run dev
    ```
4.  Abre en tu navegador la dirección indicada (usualmente `http://localhost:5173`).

---

## ⚡ Despliegue en Netlify

El proyecto es estático y extremadamente liviano, lo que lo hace perfecto para el plan gratuito de Netlify:

### Método 1: Integración con GitHub (Recomendado)
1. Sube este proyecto a tu repositorio de GitHub.
2. Inicia sesión en **Netlify** y haz clic en **"Add new site"** -> **"Import an existing project"**.
3. Selecciona tu repositorio de GitHub.
4. Configura los parámetros de compilación:
    *   **Build command**: `pnpm run build` *(o `npm run build`)*
    *   **Publish directory**: `dist`
5. Haz clic en **"Deploy Site"**. Cualquier cambio posterior que hagas en GitHub se actualizará automáticamente en producción.

### Método 2: Despliegue Directo (Drag & Drop)
1. Ejecuta `pnpm run build` en tu terminal local para compilar la carpeta `/dist` optimizada.
2. Ve a la consola de Netlify y arrastra la carpeta `/dist` directamente a la sección de carga rápida.
