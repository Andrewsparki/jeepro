"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { format, isSameDay, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Calendar as CalendarIcon,
  CheckCircle2, Circle, MoreVertical, Pencil, Trash2, Check 
} from "lucide-react";
import { 
  PlannerEvent, getPlannerEvents, deletePlannerEvent, togglePlannerEventStatus 
} from "@/features/planner/services/planner.service";
import { CreateEventDialog } from "./create-event-dialog";
import { useDialog } from "@/providers/dialog-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ContextMenuTarget } from "@/features/context-menu";

export function PlannerWorkspace() {
  const [events, setEvents] = useState<PlannerEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { confirm } = useDialog();
  
  // Dialog States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<PlannerEvent | null>(null);
  
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const pendingEvents = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    getPlannerEvents()
      .then((data) => { if (active) setEvents(data); })
      .catch((error) => {
        console.error(error);
        if (active) setLoadFailed(true);
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [loadAttempt]);

  useEffect(() => {
    if (isLoading) return;
    const id = window.location.hash.slice(1);
    if (id.startsWith("planner-event-")) {
      document.getElementById(id)?.scrollIntoView({ block: "nearest" });
    }
  }, [isLoading]);

  function applySavedEvent(event: PlannerEvent) {
    setEvents((previous) => [...previous.filter(({ id }) => id !== event.id), event]
      .sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time)));
  }

  function notifyDashboard(userId?: string) {
    window.dispatchEvent(new CustomEvent("jee-pro:planner-updated", { detail: { userId } }));
  }

  const handleToggleStatus = async (event: PlannerEvent) => {
    const id = event.id;
    if (!id || pendingEvents.current.has(id)) return;
    pendingEvents.current.add(id);
    const next = event.status === "completed" ? "pending" : "completed";
    setEvents((previous) => previous.map((item) => item.id === id ? { ...item, status: next } : item));

    try {
      const saved = await togglePlannerEventStatus(id, event.status);
      if (!saved) throw new Error("Planner did not return the saved event.");
      applySavedEvent(saved);
      notifyDashboard(saved.user_id);
      toast.success(next === "completed" ? "Study session marked complete" : "Study session marked pending");
    } catch (error) {
      console.error(error);
      applySavedEvent(event);
      toast.error("Failed to update event status");
    } finally {
      pendingEvents.current.delete(id);
    }
  };

  const handleDeleteEvent = async (event: PlannerEvent) => {
    const id = event.id;
    if (!id || pendingEvents.current.has(id)) return;
    pendingEvents.current.add(id);
    try {
      const confirmed = await confirm({
        title: "Delete Study Session?",
        message: `Delete "${event.title}" from your planner?`,
        variant: "destructive",
        confirmLabel: "Delete Event",
        cancelLabel: "Cancel",
      });
      if (!confirmed) return;
      await deletePlannerEvent(id, event.google_event_id);
      setEvents((previous) => previous.filter((item) => item.id !== id));
      notifyDashboard(event.user_id);
      toast.success("Study session deleted");
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete study event");
    } finally {
      pendingEvents.current.delete(id);
    }
  };

  const today = new Date();

  // Group events by date (agenda view)
  const groupedEvents = useMemo(() => {
    return events.reduce((acc, event) => {
      const dateKey = format(parseISO(event.start_time), "yyyy-MM-dd");
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(event);
      return acc;
    }, {} as Record<string, PlannerEvent[]>);
  }, [events]);

  const sortedDates = useMemo(() => Object.keys(groupedEvents).sort(), [groupedEvents]);

  return (
    <div className="flex flex-col h-full w-full max-w-6xl mx-auto py-8 px-8 pb-32">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Study Planner</h1>
          <p className="text-muted-foreground flex items-center gap-2">
            <CalendarIcon className="w-4 h-4" /> Schedule your prep and see today’s sessions on your dashboard.
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Button 
            onClick={() => {
              setEditingEvent(null);
              setIsCreateOpen(true);
            }}
            className="rounded-full shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="w-4 h-4 mr-2" /> New Event
          </Button>
        </div>
      </div>

      {/* Main Content (Agenda View) */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-4">
        {isLoading ? (
          <div className="space-y-10">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                <div className="flex items-center gap-4 mb-4">
                  <Skeleton className="h-6 w-32" />
                  <div className="flex-1 h-px bg-border/50" />
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {Array.from({ length: 2 }).map((_, j) => (
                    <div key={j} className="flex items-center gap-4 p-4 rounded-2xl border border-glass-border bg-glass">
                      <Skeleton className="w-6 h-6 rounded-full shrink-0" />
                      <div className="flex flex-col items-center justify-center min-w-[75px] pr-4 border-r border-border/50">
                        <Skeleton className="h-4 w-10 mb-1" />
                        <Skeleton className="h-3 w-8" />
                      </div>
                      <div className="flex-1 flex flex-col justify-center min-w-0 space-y-2">
                        <Skeleton className="h-5 w-48" />
                        <Skeleton className="h-4 w-24" />
                      </div>
                      <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : loadFailed ? (
          <div className="space-y-3">
            <p role="alert">Couldn’t load your planner.</p>
            <Button variant="outline" onClick={() => {
              setIsLoading(true);
              setLoadFailed(false);
              setLoadAttempt((attempt) => attempt + 1);
            }}>Try again</Button>
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-center border border-dashed border-border/50 rounded-3xl bg-glass-surface">
            <div className="w-20 h-20 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(120,169,255,0.2)]">
              <CalendarIcon className="w-10 h-10 text-accent opacity-90" />
            </div>
            <h3 className="text-2xl font-bold mb-3 tracking-tight">Your planner is empty</h3>
            <p className="text-sm text-muted-foreground max-w-md mb-8">
              Stay organized and on track. Create your first study session, plan revisions, or schedule mock tests to boost your productivity.
            </p>
            <Button 
              onClick={() => {
                setEditingEvent(null);
                setIsCreateOpen(true);
              }} 
              className="rounded-full px-8 h-12 shadow-[0_0_20px_rgba(120,169,255,0.25)] hover:shadow-[0_0_30px_rgba(120,169,255,0.45)] transition-all font-bold text-base"
            >
              <Plus className="w-5 h-5 mr-2" />
              Schedule your first session
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            <AnimatePresence>
              {sortedDates.map((dateString, idx) => {
                const dateObj = parseISO(dateString);
                const isToday = isSameDay(dateObj, today);
                const dayEvents = groupedEvents[dateString];

                return (
                  <motion.div 
                    key={dateString}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <h2 className={`text-lg font-semibold ${isToday ? 'text-primary' : ''}`}>
                        {isToday ? "Today" : format(dateObj, "EEEE, MMMM d")}
                      </h2>
                      <div className="flex-1 h-px bg-border/50" />
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {dayEvents.map((event) => {
                        const isCompleted = event.status === "completed";

                        return (
                          <ContextMenuTarget
                            key={event.id}
                            type="planner-event"
                            id={event.id}
                            title={event.title}
                            data={{
                              event,
                              isCompleted,
                              onToggleStatus: () => handleToggleStatus(event),
                              onEdit: () => {
                                setEditingEvent(event);
                                setIsCreateOpen(true);
                              },
                              onDelete: () => handleDeleteEvent(event),
                            }}
                            asChild
                          >
                            <div
                              id={event.id ? "planner-event-" + event.id : undefined}
                              className={`group relative flex items-center gap-4 p-4 rounded-2xl border transition-all target:ring-2 target:ring-accent ${
                                isCompleted 
                                  ? "border-glass-border/40 bg-surface/40 opacity-75" 
                                  : "border-glass-border bg-surface hover:bg-surface-hover hover:border-border"
                              }`}
                            >
                              {/* Complete Toggle Checkbox */}
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(event)}
                                className={`shrink-0 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                                  isCompleted 
                                    ? "bg-emerald-500 border-emerald-500 text-white" 
                                    : "border-muted-foreground/40 hover:border-primary text-transparent"
                                }`}
                                title={isCompleted ? "Mark as pending" : "Mark as completed"}
                              >
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </button>

                              {/* Time Slot */}
                              <div className="flex flex-col items-center justify-center min-w-[75px] pr-4 border-r border-border/50">
                                <span className="text-sm font-semibold">{format(parseISO(event.start_time), "HH:mm")}</span>
                                <span className="text-xs text-muted-foreground">{format(parseISO(event.end_time), "HH:mm")}</span>
                              </div>

                              {/* Event Details */}
                              <div className="flex-1 flex flex-col justify-center min-w-0">
                                <h3 className={`font-semibold text-foreground transition-colors line-clamp-1 ${
                                  isCompleted ? "line-through text-muted-foreground" : "group-hover:text-primary"
                                }`}>
                                  {event.title}
                                </h3>
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground font-medium">
                                  <span className="px-2 py-0.5 rounded-full border border-border/50 bg-background uppercase tracking-wider text-[10px]">
                                    {event.event_type}
                                  </span>
                                  {event.google_event_id && (
                                    <span className="flex items-center gap-1 text-emerald-500/80 text-[11px]">
                                      <CheckCircle2 className="w-3 h-3" /> Synced
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Action Menu Dropdown (⋮) */}
                              <div className="shrink-0">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="w-8 h-8 rounded-lg opacity-80 group-hover:opacity-100 hover:bg-surface-hover"
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                      <span className="sr-only">Open menu</span>
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52">
                                    <DropdownMenuItem 
                                      onClick={() => handleToggleStatus(event)}
                                    >
                                      {isCompleted ? (
                                        <>
                                          <Circle className="w-4 h-4 text-[#A4ADBB]" />
                                          <span>Mark as Pending</span>
                                        </>
                                      ) : (
                                        <>
                                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                          <span>Mark as Complete</span>
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      onClick={() => {
                                        setEditingEvent(event);
                                        setIsCreateOpen(true);
                                      }}
                                    >
                                      <Pencil className="w-4 h-4 text-[#A4ADBB]" />
                                      <span>Edit Event</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      variant="destructive"
                                      onClick={() => handleDeleteEvent(event)}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      <span>Delete Event</span>
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>

                            </div>
                          </ContextMenuTarget>
                        );
                      })}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Create & Edit Modal */}
      <CreateEventDialog 
        isOpen={isCreateOpen} 
        initialEvent={editingEvent}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingEvent(null);
        }} 
        onSuccess={applySavedEvent}
      />
    </div>
  );
}
