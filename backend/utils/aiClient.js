import { GoogleGenerativeAI } from '@google/generative-ai';

const isAiConfigured = !!process.env.GEMINI_API_KEY;

let genAI = null;
let model = null;

if (isAiConfigured) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Using gemini-1.5-flash as it is highly efficient and recommended
    model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  } catch (err) {
    console.error('Failed to initialize Gemini AI client:', err);
  }
} else {
  console.warn('GEMINI_API_KEY not configured. Running AI features in simulation mode.');
}

/**
 * Helper to call Gemini AI or fall back to simulated responses
 * @param {string} prompt 
 * @param {string} [simulationType] - Type of task for fallback simulation
 * @returns {Promise<string>} AI Text output
 */
export const generateText = async (prompt, simulationType = 'default') => {
  if (isAiConfigured && model) {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (err) {
      console.error('Gemini API Error, falling back to simulator:', err);
      // Fall through to simulator
    }
  }

  // AI SIMULATION FALLBACK ENGINE
  return new Promise((resolve) => {
    setTimeout(() => {
      switch (simulationType) {
        case 'outline':
          resolve(
            JSON.stringify({
              title: 'Mastering Full-Stack Web Development in 2026',
              outline: [
                'Introduction: The Evolving Landscape of Web Engineering',
                'Part 1: The Modern Frontend - Component Paradigms and State Management',
                'Part 2: The Resilient Backend - Micro-services, Security Headers, and DB Indexing',
                'Part 3: The Edge Frameworks - Serverless, SSR, and Edge caching',
                'Part 4: AI Co-Pilots - Structuring APIs with Generative AI Integrations',
                'Conclusion: Building Scalable Architecture for SaaS Products',
              ],
            }, null, 2)
          );
          break;
        case 'rewrite':
          resolve(
            `Here is the polished, professional version of your content:\n\n"Optimizing application execution parameters is key to achieving sub-second response times. Developers should prioritize server-side database indexes, bundle minifications, and secure CORS headers to scale their platforms to production readiness."`
          );
          break;
        case 'summarize':
          resolve(
            'SUMMARY: This article outlines key architectural principles for developing advanced SaaS applications, focusing on robust authentication mechanisms, proper indexing strategies, and modular frontends.'
          );
          break;
        case 'seo':
          resolve(
            JSON.stringify({
              readabilityScore: 88,
              contentScore: 92,
              toxicityScore: 1, // safe
              keywords: ['Full Stack', 'SaaS platform', 'Database optimization', 'JWT security'],
              seoSuggestions: [
                'Add the primary keyword to the first paragraph.',
                'Ensure all image elements contain detailed descriptive Alt attributes.',
                'Utilize header tags (H2/H3) to structure the sections logically.',
              ],
              internalLinkSuggestions: [
                'Link to the "Security Best Practices" post in Part 2.',
                'Link to "Introduction to React Hooks" in Part 1.',
              ],
              faq: [
                { q: 'What is the recommended React version?', a: 'React 18.2 or newer is recommended for its concurrent rendering features.' },
                { q: 'Why is Mongoose indexing important?', a: 'Proper index definitions reduce query lookup times from linear scans to logarithmic searches.' },
              ],
            }, null, 2)
          );
          break;
        case 'toxicity':
          // Simulate toxicity scan: simple regex
          const toxicRegex = /(kill|idiot|hate|stupid|bastard|abuse)/i;
          const isToxic = toxicRegex.test(prompt);
          resolve(
            JSON.stringify({
              isToxic,
              toxicityScore: isToxic ? 95 : 2,
              classification: isToxic ? 'Flagged' : 'Safe',
            })
          );
          break;
        case 'translate':
          resolve(
            '¡Hola Mundo! Esta es una traducción automatizada inteligente del artículo original utilizando el modelo Gemini Flash.'
          );
          break;
        default:
          resolve(
            'This is a simulated AI response. Please configure GEMINI_API_KEY in the .env file to enable live Gemini Flash outputs.'
          );
      }
    }, 1000); // 1-second simulated network latency
  });
};
