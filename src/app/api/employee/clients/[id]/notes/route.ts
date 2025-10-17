import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

// GET - Fetch all notes for a client
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    // Verify employee authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get client notes with employee names
    const { data: notes, error } = await supabase
      .from("client_notes")
      .select(`
        *,
        employees:created_by (
          first_name,
          last_name
        )
      `)
      .eq("client_id", id)
      .order("created_at", { ascending: false });

    if (error) {
      logger.error({ error: error.message || error, stack: error.stack }, 'Error fetching client notes');
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Format the response
    const formattedNotes = notes?.map((note: any) => ({
      id: note.id,
      note: note.note,
      created_at: note.created_at,
      created_by: note.created_by,
      created_by_name: note.employees ?
        `${note.employees.first_name} ${note.employees.last_name}` :
        "Unknown"
    }));

    return NextResponse.json(formattedNotes || []);
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in GET /api/employee/clients/[id]/notes');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create a new note for a client
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    // Verify employee authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get employee ID from email
    const { data: employee, error: employeeError } = await supabase
      .from("employees")
      .select("id")
      .eq("email", session.user.email)
      .single();

    if (employeeError || !employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { note } = body;

    if (!note || note.trim().length === 0) {
      return NextResponse.json(
        { error: "Note content is required" },
        { status: 400 }
      );
    }

    // Create the note
    const { data: newNote, error: createError } = await supabase
      .from("client_notes")
      .insert({
        client_id: id,
        note: note.trim(),
        created_by: employee.id,
      })
      .select(`
        *,
        employees:created_by (
          first_name,
          last_name
        )
      `)
      .single();

    if (createError) {
      logger.error({ data: createError }, 'Error creating note');
      return NextResponse.json(
        { error: createError.message },
        { status: 500 }
      );
    }

    // Format the response
    const noteData: any = newNote;
    const formattedNote = {
      id: noteData.id,
      note: noteData.note,
      created_at: noteData.created_at,
      created_by: noteData.created_by,
      created_by_name: noteData.employees ?
        `${noteData.employees.first_name} ${noteData.employees.last_name}` :
        "Unknown"
    };

    return NextResponse.json(formattedNote, { status: 201 });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in POST /api/employee/clients/[id]/notes');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
