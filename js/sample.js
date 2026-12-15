/* Inventa — sample inventory used by "Load sample data". Vendors marked (fictional) are invented. */
window.INVENTA_SAMPLE = function (lang) {
  const es = lang === 'es';
  const fic = name => name + (es ? ' (ficticio)' : ' (fictional)');
  const at = (n, h) => d(n) + 'T' + (h || '09:30') + ':00.000Z';
  const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  return [
    {
      name: es ? 'Asistente corporativo de chat' : 'Company chat assistant', vendor: 'ChatGPT Enterprise', model: 'GPT-4o', type: 'gpai',
      department: es ? 'Toda la empresa' : 'Company-wide', owner: 'CIO', status: 'approved', users: 850,
      purpose: es ? 'Redacción, resúmenes y búsqueda interna para toda la plantilla.' : 'Drafting, summarising and internal search for all staff.',
      dataTypes: ['confidential', 'customer'], autonomy: 'assistive', oversight: 'always', vendorTrains: 'no', dpa: 'yes',
      lastReview: d(40), role: 'deployer', publicService: false, screen: ['t_chat', 't_synth'], screened: true,
      checks: { literacy: true, t_chat_d: true, t_synth_d: true, g_policy: true, g_vendor: true }
    },
    {
      name: es ? 'Cribado automático de CV' : 'CV screening', vendor: fic('TalentRank'), model: 'RankEngine 3.1', type: 'saas',
      department: es ? 'RR. HH.' : 'HR', owner: es ? 'Directora de Talento' : 'Head of Talent', status: 'approved', users: 12,
      purpose: es ? 'Ordena candidaturas y propone una lista corta para cada vacante.' : 'Ranks applicants and proposes a shortlist for each vacancy.',
      dataTypes: ['personal'], autonomy: 'assistive', oversight: 'sample', vendorTrains: 'unknown', dpa: 'yes',
      lastReview: d(200), role: 'deployer', publicService: false, screen: ['h_emp', 'profiling'], screened: true,
      checks: { literacy: true, d_instr: true, d_logs: true, g_policy: true },
      history: [
        { at: at(320), changes: [{ field: 'created', from: '', to: 'unclassified' }] },
        { at: at(200, '11:15'), by: es ? 'Marta Ruiz (Compliance)' : 'Marta Ruiz (Compliance)', changes: [{ field: 'tier', from: 'unclassified', to: 'high' }, { field: 'lastReview', from: '', to: d(200) }] },
        { at: at(45, '16:40'), by: es ? 'Jorge Gil (RR. HH.)' : 'Jorge Gil (HR)', changes: [{ field: 'model', from: 'RankEngine 2.4', to: 'RankEngine 3.1' }] }
      ]
    },
    {
      name: es ? 'Cuentas personales de chatbot en Ventas' : 'Personal chatbot accounts in Sales', vendor: es ? 'Varios (cuentas gratuitas)' : 'Various (free accounts)', type: 'gpai',
      department: es ? 'Ventas' : 'Sales', owner: '', status: 'shadow', users: 30,
      purpose: es ? 'Comerciales pegan correos y propuestas de clientes para redactar respuestas.' : 'Sales reps paste client emails and proposals to draft replies.',
      dataTypes: ['customer', 'personal', 'confidential'], autonomy: 'assistive', oversight: 'always', vendorTrains: 'unknown', dpa: 'no',
      lastReview: '', role: 'deployer', publicService: false, screen: [], screened: false, checks: {}
    },
    {
      name: es ? 'Chatbot de atención al cliente' : 'Customer service chatbot', vendor: es ? 'Interno sobre un LLM' : 'In-house on top of an LLM', model: 'Claude Sonnet', type: 'internal',
      department: es ? 'Atención al cliente' : 'Customer service', owner: es ? 'Responsable de CX' : 'Head of CX', status: 'approved', users: 40000,
      purpose: es ? 'Responde dudas de clientes en la web y deriva a un agente humano.' : 'Answers customer questions on the website and hands over to a human agent.',
      dataTypes: ['personal', 'customer'], autonomy: 'automated', oversight: 'sample', vendorTrains: 'no', dpa: 'na',
      lastReview: d(90), role: 'provider', publicService: false, screen: ['t_chat', 't_synth'], screened: true,
      checks: { literacy: true, t_chat_p: true, g_policy: true }
    },
    {
      name: es ? 'Modelo de scoring de crédito' : 'Consumer credit scoring model', vendor: es ? 'Interno' : 'In-house', model: 'XGBoost v7', type: 'internal',
      department: es ? 'Riesgos' : 'Risk', owner: 'CRO', status: 'approved', users: 25,
      purpose: es ? 'Calcula la probabilidad de impago de solicitantes de préstamos personales.' : 'Estimates default probability for personal loan applicants.',
      dataTypes: ['personal'], autonomy: 'automated', oversight: 'sample', vendorTrains: 'no', dpa: 'na',
      lastReview: d(120), role: 'both', publicService: false, screen: ['h_credit', 'profiling'], screened: true,
      checks: { literacy: true, p_data: true, p_doc: true, p_logs: true, d_logs: true, d_dpia: true, g_policy: true }
    },
    {
      name: es ? 'Análisis de emociones en llamadas de empleados' : 'Agent emotion analytics', vendor: fic('MoodSense'), type: 'saas',
      department: es ? 'Contact center' : 'Contact centre', owner: es ? 'Jefe de operaciones' : 'Operations manager', status: 'pilot', users: 60,
      purpose: es ? 'Detecta el estado emocional de los agentes en cada llamada para medir su desempeño.' : 'Detects agents’ emotional state on every call to score performance.',
      dataTypes: ['personal', 'sensitive'], autonomy: 'automated', oversight: 'none', vendorTrains: 'yes', dpa: 'no',
      lastReview: d(30), role: 'deployer', publicService: false, screen: ['p_emotion', 'h_bio', 'profiling'], screened: true, checks: {}
    },
    {
      name: es ? 'Agente de pago de facturas' : 'Invoice processing agent', vendor: fic('FinFlow'), model: 'FinFlow Agent 2.0', type: 'embedded',
      department: es ? 'Finanzas' : 'Finance', owner: es ? 'Controller' : 'Financial controller', status: 'pilot', users: 6,
      purpose: es ? 'Lee facturas, las concilia con pedidos y programa pagos en el ERP.' : 'Reads invoices, matches them to purchase orders and schedules payments in the ERP.',
      dataTypes: ['confidential'], autonomy: 'agentic', oversight: 'none', vendorTrains: 'no', dpa: 'na',
      lastReview: d(400), role: 'deployer', publicService: false, screen: [], screened: true, checks: { literacy: true },
      history: [
        { at: at(400), changes: [{ field: 'created', from: '', to: 'minimal' }] },
        { at: at(25, '12:05'), by: es ? 'Ana López (Finanzas)' : 'Ana López (Finance)', changes: [
          { field: 'model', from: 'FinFlow Assist 1.4', to: 'FinFlow Agent 2.0' },
          { field: 'autonomy', from: 'assistive', to: 'agentic' },
          { field: 'oversight', from: 'always', to: 'none' }
        ] }
      ]
    },
    {
      name: es ? 'Generador de imágenes para campañas' : 'Campaign image generator', vendor: fic('PixelForge'), type: 'saas',
      department: 'Marketing', owner: 'CMO', status: 'retired', users: 8,
      purpose: es ? 'Creaba imágenes para redes sociales. Sustituido por el asistente corporativo.' : 'Created social media images. Replaced by the company assistant.',
      dataTypes: ['public'], autonomy: 'assistive', oversight: 'always', vendorTrains: 'yes', dpa: 'na',
      lastReview: d(500), role: 'deployer', publicService: false, screen: ['t_synth'], screened: true, checks: {}
    }
  ];
};
