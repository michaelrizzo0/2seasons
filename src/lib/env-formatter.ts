/**
 * .env File Formatting Utility
 *
 * Ensures .env values are properly formatted for:
 * - Shell sourcing (bash, zsh)
 * - Docker
 * - Node.js dotenv
 * - Employee settings management system
 */

export interface EnvVariable {
  key: string;
  value: string;
  comment?: string;
  section?: string;
}

/**
 * Check if a value needs to be quoted
 */
function needsQuoting(value: string): boolean {
  if (!value) return true;

  // Check for special characters that require quoting
  const specialChars = /[@#$%^&*()\[\]{}|\\;:<>?`~\s+"'!]/;

  // Check for URLs (http:// or https://)
  const isUrl = /^https?:\/\//i.test(value);

  // Check for email addresses
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  return specialChars.test(value) || isUrl || isEmail;
}

/**
 * Escape special characters in value
 */
function escapeValue(value: string): string {
  // Escape backslashes first
  let escaped = value.replace(/\\/g, '\\\\');

  // Escape double quotes
  escaped = escaped.replace(/"/g, '\\"');

  // Escape dollar signs (for variable expansion)
  escaped = escaped.replace(/\$/g, '\\$');

  // Escape backticks
  escaped = escaped.replace(/`/g, '\\`');

  return escaped;
}

/**
 * Format a value for .env file
 */
export function formatEnvValue(value: string): string {
  if (!value) return '""';

  // Always quote for maximum compatibility
  return `"${escapeValue(value)}"`;
}

/**
 * Format a single .env line
 */
export function formatEnvLine(variable: EnvVariable): string {
  const lines: string[] = [];

  // Add comment if provided
  if (variable.comment) {
    const commentLines = variable.comment.split('\n');
    commentLines.forEach(line => {
      lines.push(`# ${line.trim()}`);
    });
  }

  // Add the variable assignment
  lines.push(`${variable.key}=${formatEnvValue(variable.value)}`);

  return lines.join('\n');
}

/**
 * Parse existing .env file content
 */
export function parseEnvFile(content: string): Map<string, EnvVariable> {
  const variables = new Map<string, EnvVariable>();
  const lines = content.split('\n');

  let currentComment: string[] = [];
  let currentSection: string | undefined;

  for (const line of lines) {
    const trimmed = line.trim();

    // Empty line - reset comment buffer
    if (!trimmed) {
      currentComment = [];
      continue;
    }

    // Section header
    if (trimmed.startsWith('# ===')) {
      const nextLineIndex = lines.indexOf(line) + 1;
      if (nextLineIndex < lines.length) {
        const nextLine = lines[nextLineIndex].trim();
        if (nextLine.startsWith('#') && !nextLine.includes('===')) {
          currentSection = nextLine.replace(/^#\s*/, '');
        }
      }
      currentComment = [];
      continue;
    }

    // Comment line
    if (trimmed.startsWith('#')) {
      // Skip section dividers
      if (!trimmed.includes('===')) {
        currentComment.push(trimmed.replace(/^#\s*/, ''));
      }
      continue;
    }

    // Variable assignment
    const match = trimmed.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (match) {
      const key = match[1];
      let value = match[2];

      // Remove inline comments (everything after first unquoted #)
      const inlineCommentMatch = value.match(/^([^#]*?)(\s*#.*)$/);
      if (inlineCommentMatch && !value.startsWith('"')) {
        value = inlineCommentMatch[1].trim();
      }

      // Remove quotes if present
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      } else if (value.startsWith("'") && value.endsWith("'")) {
        value = value.slice(1, -1);
      }

      // Unescape escaped characters
      value = value.replace(/\\"/g, '"');
      value = value.replace(/\\\\/g, '\\');
      value = value.replace(/\\\$/g, '$');
      value = value.replace(/\\`/g, '`');

      variables.set(key, {
        key,
        value,
        comment: currentComment.length > 0 ? currentComment.join('\n') : undefined,
        section: currentSection,
      });

      currentComment = [];
    }
  }

  return variables;
}

/**
 * Generate .env file content from variables
 */
export function generateEnvFile(variables: Map<string, EnvVariable>): string {
  const sections = new Map<string, EnvVariable[]>();
  const noSection: EnvVariable[] = [];

  // Group by section
  for (const variable of variables.values()) {
    if (variable.section) {
      if (!sections.has(variable.section)) {
        sections.set(variable.section, []);
      }
      sections.get(variable.section)!.push(variable);
    } else {
      noSection.push(variable);
    }
  }

  const lines: string[] = [];

  // Add variables without section first
  if (noSection.length > 0) {
    noSection.forEach((v, index) => {
      if (index > 0) lines.push('');
      lines.push(formatEnvLine(v));
    });
  }

  // Add sectioned variables
  for (const [section, vars] of sections) {
    if (lines.length > 0) lines.push('');

    // Add section header
    lines.push('# =======================');
    lines.push(`# ${section.toUpperCase()}`);
    lines.push('# =======================');
    lines.push('');

    // Add variables
    vars.forEach((v, index) => {
      if (index > 0) lines.push('');
      lines.push(formatEnvLine(v));
    });
  }

  return lines.join('\n') + '\n';
}

/**
 * Update or add a variable in .env content
 */
export function updateEnvVariable(
  content: string,
  key: string,
  value: string,
  options?: {
    comment?: string;
    section?: string;
  }
): string {
  const variables = parseEnvFile(content);

  variables.set(key, {
    key,
    value,
    comment: options?.comment,
    section: options?.section || variables.get(key)?.section,
  });

  return generateEnvFile(variables);
}

/**
 * Validate .env file format
 */
export function validateEnvFile(content: string): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const lineNum = i + 1;

    // Skip empty lines and comments
    if (!trimmed || trimmed.startsWith('#')) continue;

    // Check for inline comments
    if (/^[A-Z_][A-Z0-9_]*=.*\s+#/.test(trimmed)) {
      errors.push(`Line ${lineNum}: Inline comments not allowed. Put comments on separate line above.`);
    }

    // Check for spaces around =
    if (/^[A-Z_][A-Z0-9_]*\s+=/.test(trimmed) || /^[A-Z_][A-Z0-9_]*=\s+[^"]/.test(trimmed)) {
      warnings.push(`Line ${lineNum}: Spaces around = sign detected. This may cause issues.`);
    }

    // Check variable naming
    if (trimmed.match(/^[a-z]/)) {
      warnings.push(`Line ${lineNum}: Variable should use SCREAMING_SNAKE_CASE (e.g., MY_VARIABLE).`);
    }

    // Check for unquoted special characters
    const match = trimmed.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (match) {
      const value = match[2];

      // Skip if already quoted
      if (!value.startsWith('"') && !value.startsWith("'")) {
        if (/@/.test(value)) {
          errors.push(`Line ${lineNum}: Email addresses must be quoted.`);
        }
        if (/^https?:\/\//i.test(value)) {
          errors.push(`Line ${lineNum}: URLs must be quoted.`);
        }
        if (/[+\-*()]/.test(value)) {
          warnings.push(`Line ${lineNum}: Special characters should be quoted for safety.`);
        }
        if (/\s/.test(value)) {
          errors.push(`Line ${lineNum}: Values with spaces must be quoted.`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Fix common .env formatting issues
 */
export function fixEnvFormat(content: string): string {
  const variables = parseEnvFile(content);
  return generateEnvFile(variables);
}

/**
 * Convert environment variables to .env format
 */
export function envObjectToFile(env: Record<string, string>, sections?: Record<string, string[]>): string {
  const variables = new Map<string, EnvVariable>();

  for (const [key, value] of Object.entries(env)) {
    let section: string | undefined;

    // Find section for this key
    if (sections) {
      for (const [sectionName, keys] of Object.entries(sections)) {
        if (keys.includes(key)) {
          section = sectionName;
          break;
        }
      }
    }

    variables.set(key, { key, value, section });
  }

  return generateEnvFile(variables);
}
