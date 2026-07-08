# 1.8 Diseño de Interfaz con Angular Material

Este apartado detalla el diseño visual, estético y la experiencia de usuario (UX/UI) del sistema de mesa de ayuda (HelpDesk Pro), justificando el uso de los componentes oficiales de **Angular Material** (versión 21) y explicando la arquitectura de personalización del tema global mediante hojas de estilo SASS.

---

### 1.8.1 Material Design: Detalle de Componentes Implementados

A continuación, se justifican y detallan los componentes específicos de Angular Material integrados para optimizar el flujo de trabajo y la experiencia del usuario:

#### 1. **MatToolbar** (Barra de navegación superior)
* **Uso específico:** Ubicado en la parte superior de la plantilla global (`layout.component.html`). Actúa como cabecera persistente.
* **Justificación:** Proporciona un área estándar para la identidad del sistema, el menú colapsable (sidenav) y el control de la sesión del usuario. Muestra de forma limpia el nombre del usuario autenticado, su rol y un botón de acceso rápido para cerrar sesión, garantizando accesibilidad y control visual inmediato.

#### 2. **MatSidenav** (Menú lateral de navegación privada)
* **Uso específico:** Integra el menú interactivo lateral desplegable del layout principal.
* **Justificación:** Resuelve de manera eficiente la navegación responsive. En pantallas de escritorio permanece visible para un acceso rápido y directo a las secciones del sistema (Dashboard, Tickets, Administración). En pantallas móviles, se transforma en un panel flotante colapsable que no interfiere con el contenido de trabajo principal, optimizando el área útil de la pantalla (UX adaptativa).

#### 3. **MatCard** (Contenedor de formularios y métricas rápidas)
* **Uso específico:** Empleado en la cabecera del Dashboard para mostrar las tarjetas de métricas críticas (Tickets Abiertos, En Proceso, Resueltos, Totales) y como contenedor del formulario de login y vistas de gestión.
* **Justificación:** Materializa el concepto de "superficie" de Material Design. Agrupa visualmente la información relacionada usando bordes suavizados (`--radius-md: 10px`) y una elevación sutil mediante sombras (`--shadow-sm`). Esto permite jerarquizar el contenido en pantalla, reduciendo la carga cognitiva del usuario al separar claramente cada módulo funcional.

#### 4. **MatTable con MatPaginator** (Tablas de visualización de datos)
* **Uso específico:** Utilizado en el panel de administración (`admin.html`) para listar usuarios y tickets, y en el dashboard principal para el listado interactivo de tickets de soporte.
* **Justificación:** Presenta registros de forma tabular estructurada. La directiva `MatSort` permite ordenar las columnas (por ID, prioridad, estado, fecha), mientras que `MatPaginator` fragmenta los datos de manera limpia, evitando el desplazamiento infinito. Soporta filtrado reactivo en tiempo real mediante un campo de búsqueda unificado, logrando que la exploración de grandes cantidades de registros sea fluida y de alto rendimiento.

#### 5. **MatDialog** (Ventanas modales emergentes)
* **Uso específico:** Implementado para formularios interactivos complejos, tales como:
  * `UserFormDialogComponent`: Diálogo para crear y editar datos de usuarios.
  * `TicketFormDialogComponent`: Diálogo para creación y edición de tickets de soporte.
  * `TicketDetailDialogComponent`: Diálogo emergente para ver detalles de la bitácora e historial de un ticket.
* **Justificación:** Evita la pérdida de contexto del usuario. En lugar de redirigir a pantallas dedicadas para operaciones rápidas, las ventanas emergentes bloquean temporalmente el fondo y centran la atención del operador en la tarea actual (ej. editar un usuario). Cuenta con controles intuitivos de confirmación (`Guardar` / `Cancelar`) y validaciones de formulario antes de persistir los cambios en el backend.

---

### 1.8.2 Personalización y Configuración del Tema (`styles.scss`)

La personalización visual del sistema se consolidó en el archivo de estilos globales `src/styles.scss`, el cual adopta la metodología de tematización nativa de Angular Material mediante mixins de `@angular/material`.

#### 1. Paleta de Colores
Se configuró una paleta de colores personalizada mediante el motor M2 (Material 2) que se integra de forma nativa con los componentes:

* **Primary (Primario - Indigo):** Definido usando la paleta base de índigo (`mat.$m2-indigo-palette`, tono base `600` equivalente a `#3949AB`). Este tono se aplica en elementos principales como barras de navegación, botones de acción positiva y componentes estructurales, transmitiendo seriedad, estabilidad y profesionalismo.
* **Accent (Secundario - Deep Orange):** Definido a partir de naranja profundo (`mat.$m2-deep-orange-palette`, tono base `600` equivalente a `#F4511E`). Se utiliza estratégicamente en elementos que requieren llamar la atención del usuario sin generar pánico (badges específicos, alertas medias, elementos destacados).
* **Warn (Alerta/Error - Red):** Definido sobre la paleta de rojos (`mat.$m2-red-palette`, equivalente a `#E53935`). Aplicado estrictamente en alertas críticas, validaciones de formularios incorrectas y botones de acciones destructivas (ej. eliminar un usuario o cerrar un ticket crítico).

#### 2. Tipografía Oficial
Se adoptó la tipografía moderna **Inter** importada directamente de Google Fonts. El tema tipográfico se configuró mediante `mat.m2-define-typography-config`:
* **Familia Tipográfica:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`.
* **Configuración de Niveles:**
  * `headline-5`: 24px (peso 600) para títulos principales de sección.
  * `headline-6`: 20px (peso 600) para subtítulos de tarjetas y modales.
  * `subtitle-1`/`subtitle-2`: 16px/14px (peso 500) para etiquetas importantes y cabeceras secundarias.
  * `body-1`/`body-2`: 14px/13px (peso 400) para lectura general de registros y textos descriptivos.
  * `button`: 14px (peso 600, mayúsculas o semibit) para asegurar que las acciones de los botones sean legibles y de fácil pulsación.

#### 3. Estilos Globales de Formularios y Componentes
Para garantizar consistencia y estética moderna y limpia en todas las vistas:
* **Uso de Form Fields Outline:** Todos los campos de texto (`mat-form-field`) implementan `appearance="outline"`, brindando bordes definidos pero sutiles con sombreado interactivo al enfocar.
* **Variables de CSS nativas (`:root`):** Se crearon variables para unificar colores de prioridad (`--color-alta`, `--color-critica`) y estados de tickets (`--color-abierto`, `--color-en-proceso`), aplicándolas homogéneamente en los badges de estado.
* **Redondeado y sombras unificadas:** Se sobrescribió la estética de `.mat-mdc-card` para aplicar bordes redondeados modernos de `10px` (`--radius-md`) y sombras suaves (`--shadow-sm` con efecto de elevación `--shadow-md` en hover), huyendo de la rigidez de las sombras de Material estándar para dar un aspecto moderno de SaaS Premium.
