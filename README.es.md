# Inventa — Inventario de IA y preparación para el AI Act

**Herramienta gratuita y de código abierto para saber qué IA usa tu empresa, cuál entra en el Reglamento Europeo de IA (AI Act) y qué falta por hacer.** Funciona entera en el navegador: sin servidor, sin registro y sin que los datos salgan de tu equipo.

[English version](README.md)

## El problema

Las empresas adoptan IA mucho más rápido de lo que la gobiernan. Los últimos informes de las Big Four coinciden:

| Fuente | Dato |
|---|---|
| KPMG y Universidad de Melbourne, *Trust in AI* 2025 (48.000 personas, 47 países) | Casi la mitad de los empleados reconoce usar IA saltándose las políticas de su empresa. Solo el 40% dice que su empresa tiene una guía sobre IA generativa. |
| KPMG, *Shadow AI is already here* (2025) | Los empleados recurren a herramientas no autorizadas porque son más rápidas y menos restrictivas que las oficiales. |
| Deloitte, *State of AI in the Enterprise* (2026) | Solo el 21% de las empresas que planean desplegar agentes de IA tiene un modelo maduro para gobernarlos. |
| EY, *AI Governance, Risks & Compliance Survey* (2025) | El 80% conoce el AI Act; solo el 28% dice cumplirlo por completo. |
| PwC Luxemburgo, *(Gen)AI and data use* (2025) | Crear un inventario de sistemas de IA y sus riesgos es un primer paso «sin arrepentimiento». |

Mientras tanto, el AI Act ya se aplica: prácticas prohibidas y alfabetización en IA desde febrero de 2025, transparencia desde agosto de 2026 y obligaciones de alto riesgo como muy tarde en diciembre de 2027.

No se puede gobernar lo que no se ve. El primer paso, el inventario, se sigue haciendo en hojas de cálculo, y las plataformas de gobierno de IA son de pago y pensadas para grandes corporaciones. Inventa cubre ese primer paso gratis.

## Qué hace

- **Inventario de IA**: proveedor, departamento, responsable, finalidad, datos que trata, autonomía, revisión humana y contrato. Marca la IA en la sombra.
- **Evaluación guiada del AI Act**: art. 5, anexo I, anexo III, excepción del art. 6.3 y art. 50. Clasifica cada sistema como *Prohibido*, *Alto riesgo*, *Transparencia* o *Mínimo*.
- **Lista de obligaciones** por sistema, con artículo y plazo, según la clasificación y vuestro rol (proveedor o responsable del despliegue). Marcar las cumplidas da un porcentaje de preparación.
- **Alertas de gobierno**: IA en la sombra, sin responsable, agentes sin revisión humana, datos personales sin contrato de encargo, proveedores que pueden entrenar con vuestros datos y revisiones de más de 12 meses.
- **Historial de cambios (rastro de auditoría)**: cada sistema guarda su modelo y versión, y cada cambio que puede afectar a su clasificación o responsabilidad (nivel de riesgo, modelo, proveedor, autonomía, revisión humana, datos, rol, estado, fecha de revisión) queda registrado con su fecha. Así el informe sirve como evidencia ante una auditoría, no solo como una foto.
- **Panel** con niveles de riesgo, departamentos, plazos con cuenta atrás y acciones prioritarias.
- **Informe** listo para imprimir o guardar en PDF.
- **Exportar e importar** en JSON y CSV.
- **Inglés y español**, modo claro y oscuro.

## Probarlo

Abre `index.html` en el navegador o sirve la carpeta:

```bash
python3 -m http.server 8080
```

Entra en http://localhost:8080 y pulsa **Explorar con datos de ejemplo**.

### Publicarlo gratis con GitHub Pages

1. Sube esta carpeta a un repositorio de GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. Estará en `https://<tu-usuario>.github.io/<repo>/`.

## Aviso

Inventa es una ayuda para evaluar y organizar. No es asesoramiento jurídico. Los plazos de alto riesgo siguen el Digital Omnibus sobre IA; compruébalos en el Diario Oficial y confirma las clasificaciones con tu equipo legal o de cumplimiento.

## Licencia

[MIT](LICENSE)
