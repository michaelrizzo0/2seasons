/**
 * Advanced Search Engine
 *
 * Provides comprehensive search capabilities across all entities:
 * - Customers
 * - Appointments/Bookings
 * - Invoices
 * - Employees
 * - Equipment
 * - Service Requests
 *
 * Features:
 * - Fuzzy matching
 * - Multi-field search
 * - Relevance scoring
 * - Search analytics
 * - Saved searches
 *
 * @module lib/search/search-engine
 */

import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

// ============================================================================
// Types
// ============================================================================

export type SearchableEntity =
  | 'customers'
  | 'bookings'
  | 'invoices'
  | 'employees'
  | 'equipment'
  | 'service_requests'
  | 'all';

export interface SearchQuery {
  query: string;
  entity?: SearchableEntity;
  filters?: SearchFilters;
  limit?: number;
  offset?: number;
  sortBy?: 'relevance' | 'date' | 'name';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  status?: string[];
  serviceCategory?: string[];
  priority?: string[];
  customFields?: Record<string, any>;
}

export interface SearchResult {
  id: string;
  entity: SearchableEntity;
  title: string;
  subtitle?: string;
  description?: string;
  icon?: string;
  url?: string;
  relevanceScore: number;
  matchedFields: string[];
  highlight?: Record<string, string>;
  metadata?: Record<string, any>;
}

export interface SearchResponse {
  results: SearchResult[];
  totalCount: number;
  query: string;
  executionTime: number;
  suggestions?: string[];
}

// ============================================================================
// Core Search Function
// ============================================================================

/**
 * Main search function
 *
 * Searches across specified entities and returns ranked results
 */
export async function search(
  searchQuery: SearchQuery,
  userId: string,
  userType: 'employee' | 'customer'
): Promise<SearchResponse> {
  const startTime = Date.now();

  try {
    const supabase = await createClient();

    // Track search analytics
    await trackSearchAnalytics(userId, userType, searchQuery);

    // Determine which entities to search
    const entitiesToSearch =
      searchQuery.entity === 'all' || !searchQuery.entity
        ? (['customers', 'bookings', 'invoices', 'employees', 'equipment'] as SearchableEntity[])
        : [searchQuery.entity];

    // Search each entity in parallel
    const searchPromises = entitiesToSearch.map((entity) =>
      searchEntity(supabase, entity, searchQuery, userType)
    );

    const entityResults = await Promise.all(searchPromises);

    // Flatten and combine results
    let allResults: SearchResult[] = entityResults.flat();

    // Sort by relevance score
    if (searchQuery.sortBy === 'relevance' || !searchQuery.sortBy) {
      allResults.sort((a, b) => b.relevanceScore - a.relevanceScore);
    } else if (searchQuery.sortBy === 'date') {
      allResults.sort((a, b) => {
        const dateA = new Date(a.metadata?.created_at || 0).getTime();
        const dateB = new Date(b.metadata?.created_at || 0).getTime();
        return searchQuery.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
      });
    }

    // Apply pagination
    const limit = searchQuery.limit || 50;
    const offset = searchQuery.offset || 0;
    const paginatedResults = allResults.slice(offset, offset + limit);

    // Generate suggestions for empty or low-result queries
    const suggestions =
      paginatedResults.length < 3
        ? await generateSearchSuggestions(searchQuery.query, entitiesToSearch)
        : undefined;

    const executionTime = Date.now() - startTime;

    logger.info(`Search completed in ${executionTime}ms`, {
      query: searchQuery.query,
      resultCount: paginatedResults.length,
      userId,
    });

    return {
      results: paginatedResults,
      totalCount: allResults.length,
      query: searchQuery.query,
      executionTime,
      suggestions,
    };
  } catch (error) {
    logger.error(`Search error: ${error}`);
    throw error;
  }
}

/**
 * Search a specific entity type
 */
async function searchEntity(
  supabase: any,
  entity: SearchableEntity,
  query: SearchQuery,
  userType: 'employee' | 'customer'
): Promise<SearchResult[]> {
  const searchTerm = query.query.toLowerCase().trim();

  if (!searchTerm) return [];

  switch (entity) {
    case 'customers':
      return searchCustomers(supabase, searchTerm, query.filters);

    case 'bookings':
      return searchBookings(supabase, searchTerm, query.filters, userType);

    case 'invoices':
      return searchInvoices(supabase, searchTerm, query.filters, userType);

    case 'employees':
      return userType === 'employee'
        ? searchEmployees(supabase, searchTerm, query.filters)
        : [];

    case 'equipment':
      return searchEquipment(supabase, searchTerm, query.filters);

    case 'service_requests':
      return searchServiceRequests(supabase, searchTerm, query.filters, userType);

    default:
      return [];
  }
}

// ============================================================================
// Entity-Specific Search Functions
// ============================================================================

/**
 * Search customers
 */
async function searchCustomers(
  supabase: any,
  searchTerm: string,
  filters?: SearchFilters
): Promise<SearchResult[]> {
  try {
    let query = supabase
      .from('customers')
      .select('id, first_name, last_name, email, phone, customer_since, created_at')
      .is('deleted_at', null);

    // Full-text search simulation (PostgreSQL text search would be better)
    query = query.or(
      `first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`
    );

    const { data, error } = await query.limit(100);

    if (error) {
      logger.error(`Customer search error: ${error.message}`);
      return [];
    }

    return (
      data?.map((customer: any) => ({
        id: customer.id,
        entity: 'customers' as SearchableEntity,
        title: `${customer.first_name} ${customer.last_name}`,
        subtitle: customer.email,
        description: customer.phone,
        icon: 'user',
        url: `/employee/clients/${customer.id}`,
        relevanceScore: calculateRelevance(
          searchTerm,
          `${customer.first_name} ${customer.last_name} ${customer.email} ${customer.phone}`
        ),
        matchedFields: getMatchedFields(searchTerm, customer, [
          'first_name',
          'last_name',
          'email',
          'phone',
        ]),
        metadata: {
          customer_since: customer.customer_since,
          created_at: customer.created_at,
        },
      })) || []
    );
  } catch (error) {
    logger.error(`Customer search error: ${error}`);
    return [];
  }
}

/**
 * Search bookings/appointments
 */
async function searchBookings(
  supabase: any,
  searchTerm: string,
  filters?: SearchFilters,
  userType?: 'employee' | 'customer'
): Promise<SearchResult[]> {
  try {
    let query = supabase
      .from('bookings')
      .select(
        `
        id,
        service_category,
        scheduled_start,
        scheduled_end,
        status,
        description,
        is_emergency,
        created_at,
        customers:customer_id (first_name, last_name, email),
        addresses:address_id (street, city)
      `
      );

    // Apply filters
    if (filters?.status && filters.status.length > 0) {
      query = query.in('status', filters.status);
    }

    if (filters?.serviceCategory && filters.serviceCategory.length > 0) {
      query = query.in('service_category', filters.serviceCategory);
    }

    if (filters?.dateRange) {
      query = query
        .gte('scheduled_start', filters.dateRange.start.toISOString())
        .lte('scheduled_start', filters.dateRange.end.toISOString());
    }

    // Search in description and service category
    query = query.or(`service_category.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);

    const { data, error } = await query.limit(100);

    if (error) {
      logger.error(`Booking search error: ${error.message}`);
      return [];
    }

    return (
      data?.map((booking: any) => {
        const customerName = booking.customers
          ? `${booking.customers.first_name} ${booking.customers.last_name}`
          : 'Unknown';

        return {
          id: booking.id,
          entity: 'bookings' as SearchableEntity,
          title: `${booking.service_category} - ${customerName}`,
          subtitle: new Date(booking.scheduled_start).toLocaleDateString(),
          description: booking.description || booking.addresses?.street,
          icon: booking.is_emergency ? 'alert-circle' : 'calendar',
          url:
            userType === 'employee'
              ? `/employee/bookings/${booking.id}`
              : `/customer/appointments/${booking.id}`,
          relevanceScore: calculateRelevance(
            searchTerm,
            `${booking.service_category} ${booking.description} ${customerName}`
          ),
          matchedFields: getMatchedFields(searchTerm, booking, [
            'service_category',
            'description',
          ]),
          metadata: {
            status: booking.status,
            scheduled_start: booking.scheduled_start,
            is_emergency: booking.is_emergency,
            created_at: booking.created_at,
          },
        };
      }) || []
    );
  } catch (error) {
    logger.error(`Booking search error: ${error}`);
    return [];
  }
}

/**
 * Search invoices
 */
async function searchInvoices(
  supabase: any,
  searchTerm: string,
  filters?: SearchFilters,
  userType?: 'employee' | 'customer'
): Promise<SearchResult[]> {
  try {
    let query = supabase.from('invoices').select(`
        id,
        invoice_number,
        total_amount,
        status,
        due_date,
        created_at,
        customers:customer_id (first_name, last_name)
      `);

    // Search by invoice number or amount
    query = query.or(
      `invoice_number.ilike.%${searchTerm}%,total_amount::text.ilike.%${searchTerm}%`
    );

    if (filters?.status && filters.status.length > 0) {
      query = query.in('status', filters.status);
    }

    const { data, error } = await query.limit(100);

    if (error) {
      logger.error(`Invoice search error: ${error.message}`);
      return [];
    }

    return (
      data?.map((invoice: any) => {
        const customerName = invoice.customers
          ? `${invoice.customers.first_name} ${invoice.customers.last_name}`
          : 'Unknown';

        return {
          id: invoice.id,
          entity: 'invoices' as SearchableEntity,
          title: `Invoice #${invoice.invoice_number}`,
          subtitle: customerName,
          description: `$${invoice.total_amount.toFixed(2)} - ${invoice.status}`,
          icon: 'file-text',
          url:
            userType === 'employee'
              ? `/employee/invoices/${invoice.id}`
              : `/customer/invoices/${invoice.id}`,
          relevanceScore: calculateRelevance(searchTerm, invoice.invoice_number),
          matchedFields: getMatchedFields(searchTerm, invoice, ['invoice_number']),
          metadata: {
            amount: invoice.total_amount,
            status: invoice.status,
            due_date: invoice.due_date,
            created_at: invoice.created_at,
          },
        };
      }) || []
    );
  } catch (error) {
    logger.error(`Invoice search error: ${error}`);
    return [];
  }
}

/**
 * Search employees (employee portal only)
 */
async function searchEmployees(
  supabase: any,
  searchTerm: string,
  filters?: SearchFilters
): Promise<SearchResult[]> {
  try {
    const query = supabase
      .from('employees')
      .select('id, first_name, last_name, email, role, is_active')
      .eq('is_active', true)
      .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);

    const { data, error } = await query.limit(50);

    if (error) {
      logger.error(`Employee search error: ${error.message}`);
      return [];
    }

    return (
      data?.map((employee: any) => ({
        id: employee.id,
        entity: 'employees' as SearchableEntity,
        title: `${employee.first_name} ${employee.last_name}`,
        subtitle: employee.role,
        description: employee.email,
        icon: 'user',
        url: `/employee/team/${employee.id}`,
        relevanceScore: calculateRelevance(
          searchTerm,
          `${employee.first_name} ${employee.last_name} ${employee.email}`
        ),
        matchedFields: getMatchedFields(searchTerm, employee, [
          'first_name',
          'last_name',
          'email',
        ]),
        metadata: {
          role: employee.role,
          is_active: employee.is_active,
        },
      })) || []
    );
  } catch (error) {
    logger.error(`Employee search error: ${error}`);
    return [];
  }
}

/**
 * Search equipment
 */
async function searchEquipment(
  supabase: any,
  searchTerm: string,
  filters?: SearchFilters
): Promise<SearchResult[]> {
  try {
    const query = supabase
      .from('customer_equipment')
      .select(
        `
        id,
        equipment_type,
        brand,
        model,
        serial_number,
        created_at,
        customers:customer_id (first_name, last_name)
      `
      )
      .or(
        `equipment_type.ilike.%${searchTerm}%,brand.ilike.%${searchTerm}%,model.ilike.%${searchTerm}%,serial_number.ilike.%${searchTerm}%`
      );

    const { data, error } = await query.limit(100);

    if (error) {
      logger.error(`Equipment search error: ${error.message}`);
      return [];
    }

    return (
      data?.map((equipment: any) => {
        const customerName = equipment.customers
          ? `${equipment.customers.first_name} ${equipment.customers.last_name}`
          : 'Unknown';

        return {
          id: equipment.id,
          entity: 'equipment' as SearchableEntity,
          title: `${equipment.brand} ${equipment.model}`,
          subtitle: equipment.equipment_type,
          description: `${customerName} - SN: ${equipment.serial_number}`,
          icon: 'tool',
          url: `/employee/equipment/${equipment.id}`,
          relevanceScore: calculateRelevance(
            searchTerm,
            `${equipment.equipment_type} ${equipment.brand} ${equipment.model} ${equipment.serial_number}`
          ),
          matchedFields: getMatchedFields(searchTerm, equipment, [
            'equipment_type',
            'brand',
            'model',
            'serial_number',
          ]),
          metadata: {
            customer_name: customerName,
            created_at: equipment.created_at,
          },
        };
      }) || []
    );
  } catch (error) {
    logger.error(`Equipment search error: ${error}`);
    return [];
  }
}

/**
 * Search service requests
 */
async function searchServiceRequests(
  supabase: any,
  searchTerm: string,
  filters?: SearchFilters,
  userType?: 'employee' | 'customer'
): Promise<SearchResult[]> {
  try {
    const query = supabase
      .from('service_requests')
      .select(
        `
        id,
        title,
        description,
        status,
        priority,
        created_at,
        customers:customer_id (first_name, last_name)
      `
      )
      .or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);

    const { data, error } = await query.limit(100);

    if (error) {
      logger.error(`Service request search error: ${error.message}`);
      return [];
    }

    return (
      data?.map((request: any) => {
        const customerName = request.customers
          ? `${request.customers.first_name} ${request.customers.last_name}`
          : 'Unknown';

        return {
          id: request.id,
          entity: 'service_requests' as SearchableEntity,
          title: request.title,
          subtitle: customerName,
          description: request.description?.substring(0, 100),
          icon: 'message-square',
          url:
            userType === 'employee'
              ? `/employee/requests/${request.id}`
              : `/customer/requests/${request.id}`,
          relevanceScore: calculateRelevance(
            searchTerm,
            `${request.title} ${request.description}`
          ),
          matchedFields: getMatchedFields(searchTerm, request, ['title', 'description']),
          metadata: {
            status: request.status,
            priority: request.priority,
            created_at: request.created_at,
          },
        };
      }) || []
    );
  } catch (error) {
    logger.error(`Service request search error: ${error}`);
    return [];
  }
}

// ============================================================================
// Relevance Scoring
// ============================================================================

/**
 * Calculate relevance score (0-100)
 *
 * Factors:
 * - Exact match: 100
 * - Starts with: 80
 * - Contains: 60
 * - Fuzzy match: 40
 */
function calculateRelevance(searchTerm: string, text: string): number {
  const lowerSearch = searchTerm.toLowerCase();
  const lowerText = text.toLowerCase();

  // Exact match
  if (lowerText === lowerSearch) return 100;

  // Starts with
  if (lowerText.startsWith(lowerSearch)) return 80;

  // Contains whole word
  if (lowerText.includes(` ${lowerSearch} `)) return 70;

  // Contains anywhere
  if (lowerText.includes(lowerSearch)) return 60;

  // Fuzzy match (Levenshtein distance)
  const distance = levenshteinDistance(lowerSearch, lowerText);
  const maxLength = Math.max(lowerSearch.length, lowerText.length);
  const similarity = 1 - distance / maxLength;

  return Math.max(0, similarity * 40);
}

/**
 * Levenshtein distance for fuzzy matching
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

/**
 * Get which fields matched the search term
 */
function getMatchedFields(searchTerm: string, obj: any, fields: string[]): string[] {
  const lowerSearch = searchTerm.toLowerCase();
  const matched: string[] = [];

  for (const field of fields) {
    const value = obj[field];
    if (value && String(value).toLowerCase().includes(lowerSearch)) {
      matched.push(field);
    }
  }

  return matched;
}

// ============================================================================
// Search Analytics
// ============================================================================

/**
 * Track search for analytics
 */
async function trackSearchAnalytics(
  userId: string,
  userType: 'employee' | 'customer',
  query: SearchQuery
): Promise<void> {
  try {
    const supabase = await createClient();

    await supabase.from('search_analytics').insert({
      user_id: userId,
      user_type: userType,
      query: query.query,
      entity: query.entity || 'all',
      filters: query.filters || {},
      created_at: new Date().toISOString(),
    });
  } catch (error) {
    // Don't fail search if analytics fails
    logger.warn(`Failed to track search analytics: ${error}`);
  }
}

// ============================================================================
// Search Suggestions
// ============================================================================

/**
 * Generate search suggestions for low-result queries
 */
async function generateSearchSuggestions(
  query: string,
  entities: SearchableEntity[]
): Promise<string[]> {
  // For now, return common search patterns
  // In future, could use AI or popular searches
  const suggestions = [
    'Try searching by customer name',
    'Try searching by invoice number',
    'Try searching by date range',
    'Check spelling and try again',
  ];

  return suggestions.slice(0, 3);
}

// ============================================================================
// Export All
// ============================================================================

export default {
  search,
  calculateRelevance,
};
