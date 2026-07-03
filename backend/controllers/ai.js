import { generateText } from '../utils/aiClient.js';
import { AppError } from '../middleware/error.js';

/**
 * Generate a blog title and outline based on a brief topic prompt
 */
export const generateBlogOutline = async (req, res, next) => {
  try {
    const { topic } = req.body;
    if (!topic) {
      return next(new AppError('Please provide a topic prompt', 400));
    }

    const prompt = `You are an expert content strategist. Generate an optimized blog post title and a detailed outline for the topic: "${topic}". Return the output strictly as a JSON object containing keys "title" (string) and "outline" (array of strings).`;

    const aiOutput = await generateText(prompt, 'outline');

    let result;
    try {
      // Find JSON block in case Gemini wraps in markdown fences
      const jsonStr = aiOutput.replace(/```json|```/g, '').trim();
      result = JSON.parse(jsonStr);
    } catch (e) {
      result = {
        title: `Comprehensive Guide to ${topic}`,
        outline: ['Introduction', 'Core Concepts', 'Step-by-Step Implementation', 'Best Practices', 'Conclusion'],
        rawResponse: aiOutput,
      };
    }

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Generate a complete blog post draft based on a title/outline
 */
export const generateBlogDraft = async (req, res, next) => {
  try {
    const { title, outline } = req.body;
    if (!title) {
      return next(new AppError('Please provide a title', 400));
    }

    const outlineText = Array.isArray(outline) ? outline.join(', ') : outline || 'standard layout';
    const prompt = `Write a complete, highly engaging and informative blog post titled "${title}". Use the following sections: ${outlineText}. Write it in Markdown format. Keep the tone professional, educational, and engaging. Include section headings.`;

    const content = await generateText(prompt, 'draft');

    res.status(200).json({
      status: 'success',
      data: { content },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Rewrite blog section based on desired style (professional, casual, shorten, expand, grammar)
 */
export const rewriteBlog = async (req, res, next) => {
  try {
    const { text, style } = req.body; // style: 'professional', 'casual', 'shorten', 'expand', 'grammar'
    if (!text || !style) {
      return next(new AppError('Please provide text and desired rewrite style', 400));
    }

    let instruction = 'Rewrite the following text to improve grammar and sentence flow.';
    if (style === 'professional') instruction = 'Rewrite the following text in a highly professional, business-friendly, and authoritative tone.';
    if (style === 'casual') instruction = 'Rewrite the following text in an engaging, conversational, friendly, and casual tone.';
    if (style === 'shorten') instruction = 'Rewrite the following text to make it extremely concise while keeping the core message intact.';
    if (style === 'expand') instruction = 'Rewrite the following text, expanding on the details and adding more explanatory context.';

    const prompt = `${instruction}\n\nOriginal Text: "${text}"\n\nRewritten Text:`;

    const rewrittenText = await generateText(prompt, 'rewrite');

    res.status(200).json({
      status: 'success',
      data: { rewrittenText },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Summarize blog content
 */
export const summarizeBlog = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content) {
      return next(new AppError('Content is required to generate a summary', 400));
    }

    const prompt = `Summarize the following blog post content in 2-3 sentences. Capture the key takeaways:\n\n${content}\n\nSummary:`;

    const summary = await generateText(prompt, 'summarize');

    res.status(200).json({
      status: 'success',
      data: { summary },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Perform an SEO evaluation, toxicity, readability, and FAQ generation
 */
export const analyzeSEO = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!content) {
      return next(new AppError('Content is required for SEO analysis', 400));
    }

    const prompt = `Perform an SEO and content audit on the following article.
    Title: "${title || 'Untitled'}"
    Content: "${content}"
    
    Evaluate the article and return a JSON object with:
    1. "readabilityScore" (integer 0-100)
    2. "contentScore" (integer 0-100)
    3. "toxicityScore" (integer 0-100 indicating toxicity/abusive content)
    4. "keywords" (array of 4-6 relevant keywords)
    5. "seoSuggestions" (array of 3 specific content optimization tips)
    6. "internalLinkSuggestions" (array of 2 context links to suggest)
    7. "faq" (array of 2 FAQs with "q" and "a" properties)
    
    Return output strictly in JSON format.`;

    const aiOutput = await generateText(prompt, 'seo');

    let result;
    try {
      const jsonStr = aiOutput.replace(/```json|```/g, '').trim();
      result = JSON.parse(jsonStr);
    } catch (e) {
      // Fallback object structure
      result = {
        readabilityScore: 80,
        contentScore: 75,
        toxicityScore: 0,
        keywords: ['Blogging', 'AI Writer'],
        seoSuggestions: ['Incorporate more visual assets.', 'Enlarge H2 headers.'],
        internalLinkSuggestions: ['Link to previous blog posts.'],
        faq: [{ q: 'What is this article about?', a: 'This is a general summary FAQ.' }],
        rawResponse: aiOutput,
      };
    }

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toxicity Check for Comments / Content
 */
export const checkToxicity = async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text) {
      return next(new AppError('Please provide text to evaluate', 400));
    }

    const prompt = `Analyze if the following text contains hate speech, abuse, toxicity, threats, or severe profanity:
    "${text}"
    
    Return a JSON object containing keys:
    - "isToxic" (boolean)
    - "toxicityScore" (integer 0-100)
    - "classification" ("Safe" or "Flagged")`;

    const aiOutput = await generateText(prompt, 'toxicity');

    let result;
    try {
      const jsonStr = aiOutput.replace(/```json|```/g, '').trim();
      result = JSON.parse(jsonStr);
    } catch (e) {
      result = {
        isToxic: false,
        toxicityScore: 5,
        classification: 'Safe',
      };
    }

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Automatic Translation
 */
export const translateContent = async (req, res, next) => {
  try {
    const { text, targetLanguage } = req.body; // e.g. targetLanguage: 'Spanish', 'French', 'Hindi'
    if (!text || !targetLanguage) {
      return next(new AppError('Text and target language are required', 400));
    }

    const prompt = `Translate the following text into ${targetLanguage}. Maintain the formatting, layout, and original tone. Do not add any conversational filler, return only the translated text:\n\n"${text}"`;

    const translatedText = await generateText(prompt, 'translate');

    res.status(200).json({
      status: 'success',
      data: { translatedText },
    });
  } catch (err) {
    next(err);
  }
};
