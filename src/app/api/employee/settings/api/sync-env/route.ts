/**
 * Sync API Configurations to .env File
 * POST /api/employee/settings/api/sync-env
 *
 * Reads API configurations from database and writes them to .env file
 * with proper formatting (quoted values, no inline comments)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { promises as fs } from 'fs';
import * as path from 'path';
import { logger } from '@/lib/logger';
import {
  parseEnvFile,
  generateEnvFile,
  validateEnvFile,
  formatEnvValue,
  type EnvVariable,
} from '@/lib/env-formatter';

export const dynamic = 'force-dynamic';

// Mapping of service names to .env variable prefixes
const SERVICE_ENV_MAPPINGS: Record<string, { section: string; variables: Record<string, string> }> = {
  stripe: {
    section: 'STRIPE',
    variables: {
      publishable_key: 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY',
      secret_key: 'STRIPE_SECRET_KEY',
      webhook_secret: 'STRIPE_WEBHOOK_SECRET',
    },
  },
  twilio: {
    section: 'TWILIO',
    variables: {
      account_sid: 'TWILIO_ACCOUNT_SID',
      auth_token: 'TWILIO_AUTH_TOKEN',
      phone_number: 'TWILIO_PHONE_NUMBER',
      verify_service_sid: 'TWILIO_VERIFY_SERVICE_SID',
    },
  },
  resend: {
    section: 'EMAIL (Resend)',
    variables: {
      api_key: 'RESEND_API_KEY',
      from_email: 'RESEND_FROM_EMAIL',
      from_name: 'RESEND_FROM_NAME',
    },
  },
  mapbox: {
    section: 'MAPBOX',
    variables: {
      token: 'NEXT_PUBLIC_MAPBOX_TOKEN',
      access_token: 'MAPBOX_SECRET_TOKEN',
    },
  },
  usps: {
    section: 'USPS',
    variables: {
      user_id: 'USPS_USER_ID',
      api_url: 'USPS_API_URL',
    },
  },
  openweather: {
    section: 'WEATHER',
    variables: {
      api_key: 'OPENWEATHER_API_KEY',
    },
  },
  quickbooks: {
    section: 'QUICKBOOKS',
    variables: {
      client_id: 'QUICKBOOKS_CLIENT_ID',
      client_secret: 'QUICKBOOKS_CLIENT_SECRET',
      redirect_uri: 'QUICKBOOKS_REDIRECT_URI',
      environment: 'QUICKBOOKS_ENVIRONMENT',
    },
  },
  google_calendar: {
    section: 'GOOGLE CALENDAR',
    variables: {
      client_id: 'GOOGLE_CALENDAR_CLIENT_ID',
      client_secret: 'GOOGLE_CALENDAR_CLIENT_SECRET',
      redirect_uri: 'GOOGLE_CALENDAR_REDIRECT_URI',
    },
  },
};

/**
 * POST - Sync API configurations to .env file
 */
export async function POST(request: NextRequest) {
  try {
    const employeeId = request.headers.get('x-employee-id');

    if (!employeeId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify admin/CEO role
    const supabase = getSupabaseAdmin();
    const { data: employee } = await supabase
      .from('employees')
      .select('role')
      .eq('id', employeeId)
      .single();

    const allowedRoles = ['admin', 'ceo'];
    if (!employee || !allowedRoles.includes(employee.role?.toLowerCase())) {
      return NextResponse.json(
        { error: 'Only administrators can sync .env file' },
        { status: 403 }
      );
    }

    // Get all API configurations
    const { data: configs, error: configError } = await supabase
      .from('api_configurations')
      .select('service_name, credentials, config')
      .order('service_name');

    if (configError) {
      throw new Error(`Failed to fetch configurations: ${configError.message}`);
    }

    // Read existing .env file
    const envPath = path.join(process.cwd(), '.env');
    let envContent = '';

    try {
      envContent = await fs.readFile(envPath, 'utf-8');
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw new Error(`Failed to read .env file: ${error.message}`);
      }
      // File doesn't exist, will create new one
    }

    // Parse existing variables
    const variables = parseEnvFile(envContent);

    // Update variables from configurations
    let updatedCount = 0;
    const updates: string[] = [];

    for (const config of configs || []) {
      const mapping = SERVICE_ENV_MAPPINGS[config.service_name];

      if (!mapping) {
        logger.warn(`No .env mapping for service: ${config.service_name}`);
        continue;
      }

      // Process credentials
      if (config.credentials) {
        for (const [credKey, envVar] of Object.entries(mapping.variables)) {
          const value = config.credentials[credKey];

          if (value !== undefined && value !== null) {
            const existingVar = variables.get(envVar);

            // Only update if value changed or doesn't exist
            if (!existingVar || existingVar.value !== value) {
              variables.set(envVar, {
                key: envVar,
                value: String(value),
                section: mapping.section,
                comment: existingVar?.comment, // Preserve existing comments
              });

              updatedCount++;
              updates.push(`${envVar}=${formatEnvValue(String(value))}`);
            }
          }
        }
      }

      // Process config object for additional settings
      if (config.config) {
        // Handle config-specific variables (if any)
        const configVars = Object.entries(config.config);
        for (const [key, value] of configVars) {
          // Convert config key to potential env var (e.g., api_url -> SERVICENAME_API_URL)
          const potentialEnvVar = `${config.service_name.toUpperCase()}_${key.toUpperCase()}`;

          // Check if this is a known variable
          if (Object.values(mapping.variables).includes(potentialEnvVar)) {
            const existingVar = variables.get(potentialEnvVar);

            if (!existingVar || existingVar.value !== String(value)) {
              variables.set(potentialEnvVar, {
                key: potentialEnvVar,
                value: String(value),
                section: mapping.section,
              });

              updatedCount++;
              updates.push(`${potentialEnvVar}=${formatEnvValue(String(value))}`);
            }
          }
        }
      }
    }

    // Generate formatted .env content
    const newEnvContent = generateEnvFile(variables);

    // Validate before writing
    const validation = validateEnvFile(newEnvContent);

    if (!validation.valid) {
      return NextResponse.json(
        {
          error: 'Generated .env file has validation errors',
          errors: validation.errors,
          warnings: validation.warnings,
        },
        { status: 400 }
      );
    }

    // Create backup of existing .env
    if (envContent) {
      const backupPath = path.join(
        process.cwd(),
        `.env.backup.${Date.now()}`
      );
      await fs.writeFile(backupPath, envContent, 'utf-8');
    }

    // Write new .env file
    await fs.writeFile(envPath, newEnvContent, 'utf-8');

    // Log the sync action
    await supabase.from('audit_log').insert({
      action: 'env_file_synced',
      performed_by: employeeId,
      resource_type: 'environment',
      changes: {
        updated_variables: updates,
        validation_warnings: validation.warnings,
      },
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: '.env file synchronized successfully',
      updated_count: updatedCount,
      warnings: validation.warnings,
      updates: updates,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Sync .env] Error');

    return NextResponse.json(
      {
        error: 'Failed to sync .env file',
        details: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET - Validate current .env file format
 */
export async function GET(request: NextRequest) {
  try {
    const employeeId = request.headers.get('x-employee-id');

    if (!employeeId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Read .env file
    const envPath = path.join(process.cwd(), '.env');
    const envContent = await fs.readFile(envPath, 'utf-8');

    // Validate format
    const validation = validateEnvFile(envContent);

    return NextResponse.json({
      success: true,
      valid: validation.valid,
      errors: validation.errors,
      warnings: validation.warnings,
    });

  } catch (error: any) {
    logger.error({ error: error.message || error, stack: error.stack }, '[Validate .env] Error');

    return NextResponse.json(
      {
        error: 'Failed to validate .env file',
        details: error.message,
      },
      { status: 500 }
    );
  }
}
