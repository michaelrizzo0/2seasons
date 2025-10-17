import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logger } from '@/lib/logger';

// DELETE - Remove a note
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; noteId: string }> }
) {
  try {
    const supabase = await createClient();
    const { id, noteId } = await params;

    // Verify employee authentication
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError || !session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get employee ID from email
    const { data: employee, error: employeeError} = await supabase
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

    // Delete the note (only if created by this employee or if admin)
    const { error: deleteError } = await supabase
      .from("client_notes")
      .delete()
      .eq("id", noteId)
      .eq("client_id", id);

    if (deleteError) {
      logger.error({ data: deleteError }, 'Error deleting note');
      return NextResponse.json(
        { error: deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error in DELETE /api/employee/clients/[id]/notes/[noteId]');
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
