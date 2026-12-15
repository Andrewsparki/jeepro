"use client";

import { useState } from "react";
import { format, addHours, parseISO, differenceInMinutes } from "date-fns";
import { Loader2, Calendar as CalendarIcon, Clock, Link as LinkIcon, Check } from "lucide-react";
import { createPlannerEvent, updatePlannerEvent, EventType, PlannerEvent } from "@/features/planner/services/planner.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import { Modal } from "@/components/ui/modal";

interface CreateEventDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (event: PlannerEvent) => void;
  initialEvent?: PlannerEvent | null;
  defaultDate?: Date;
  defaultChapterId?: string;
  defaultSubjectId?: string;
}

const EVENT_TYPES: EventType[] = [
  "Study Session", 
  "Revision Session", 
  "Formula Review", 
  "PYQ Practice", 
  "Mock Test", 
  "Custom Task"
];

export function CreateEventDialog({ 
  isOpen, 
  onClose, 
  onSuccess, 
  initialEvent = null,
  defaultDate, 
  defaultChapterId, 
  defaultSubjectId 
}: CreateEventDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-[425px] p-0 overflow-hidden"
    >
      <CreateEventFormContent
        key={initialEvent?.id || "new-event"}
        onClose={onClose}
        onSuccess={onSuccess}
        initialEvent={initialEvent}
        defaultDate={defaultDate}
        defaultChapterId={defaultChapterId}
        defaultSubjectId={defaultSubjectId}
      />
    </Modal>
  );
}

interface CreateEventFormContentProps {
  onClose: () => void;
  onSuccess?: (event: PlannerEvent) => void;
  initialEvent?: PlannerEvent | null;
  defaultDate?: Date;
  defaultChapterId?: string;
  defaultSubjectId?: string;
}

function CreateEventFormContent({
  onClose,
  onSuccess,
  initialEvent,
  defaultDate,
  defaultChapterId,
  defaultSubjectId,
}: CreateEventFormContentProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize state directly from initialEvent or defaults (No useEffect needed!)
  const [title, setTitle] = useState(() => initialEvent?.title || "");
  const [eventType, setEventType] = useState<EventType>(() => initialEvent?.event_type || "Study Session");
  
  const [date, setDate] = useState(() => {
    if (initialEvent?.start_time) {
      return format(parseISO(initialEvent.start_time), "yyyy-MM-dd");
    }
    return format(defaultDate || new Date(), "yyyy-MM-dd");
  });

  const [time, setTime] = useState(() => {
    if (initialEvent?.start_time) {
      return format(parseISO(initialEvent.start_time), "HH:mm");
    }
    return format(defaultDate || new Date(), "HH:mm");
  });

  const [durationHours, setDurationHours] = useState(() => {
    if (initialEvent?.start_time && initialEvent?.end_time) {
      const startDate = parseISO(initialEvent.start_time);
      const endDate = parseISO(initialEvent.end_time);
      return differenceInMinutes(endDate, startDate) / 60;
    }
    return 2;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    
    // Construct start and end times
    const startDateTime = new Date(`${date}T${time}`);
    const endDateTime = addHours(startDateTime, durationHours);

    try {
      const changes = {
        title: title.trim(),
        event_type: eventType,
        start_time: startDateTime.toISOString(),
        end_time: endDateTime.toISOString(),
      };
      const saved = initialEvent?.id
        ? await updatePlannerEvent({ ...initialEvent, ...changes })
        : await createPlannerEvent({
            ...changes,
            chapter_id: defaultChapterId,
            subject_id: defaultSubjectId,
            status: "pending",
          });
      if (!saved) throw new Error("Planner did not return the saved event.");
      window.dispatchEvent(new CustomEvent("jee-pro:planner-updated", { detail: { userId: saved.user_id } }));
      toast.success(initialEvent?.id ? "Study session updated" : "Study session scheduled");
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(initialEvent ? "Failed to update session" : "Failed to schedule session");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6">
      <div className="flex flex-col gap-2 text-center sm:text-left">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          {initialEvent ? "Edit Session" : "Schedule Session"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {initialEvent 
            ? "Make changes to your scheduled study session." 
            : "Plan your study time. This will sync to Google Calendar if connected."}
        </p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6 mt-6">
        <div className="space-y-4">
          
          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Session Title
            </label>
            <Input 
              placeholder="e.g. Mechanics Deep Dive" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-surface border-border/50"
              required
            />
          </div>

          {/* Event Type */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_TYPES.map((type) => {
                const isSelected = eventType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setEventType(type)}
                    className={cn(
                      "h-10 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-all duration-200 border cursor-pointer",
                      isSelected
                        ? "bg-accent/20 border-accent text-foreground shadow-[0_0_15px_rgba(120,169,255,0.25)] scale-[1.02]"
                        : "bg-white/[0.03] border-white/10 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground hover:border-white/20"
                    )}
                  >
                    <span className="truncate">{type}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-accent shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <CalendarIcon className="w-3.5 h-3.5" /> Date
              </label>
              <Input 
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-surface border-border/50"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Start Time
              </label>
              <Input 
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-surface border-border/50"
                required
              />
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
              Duration (Hours)
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[...new Set([0.5, 1, 2, 3, 4, durationHours])].sort((a, b) => a - b).map((hours) => {
                const isSelected = durationHours === hours;
                return (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => setDurationHours(hours)}
                    className={cn(
                      "h-9 rounded-xl text-xs font-semibold flex items-center justify-center transition-all duration-200 border cursor-pointer",
                      isSelected
                        ? "bg-accent border-accent text-[#0B0D12] font-bold shadow-[0_0_15px_rgba(120,169,255,0.35)] scale-[1.03]"
                        : "bg-white/[0.03] border-white/10 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground hover:border-white/20"
                    )}
                  >
                    {Math.round(hours * 60)} min
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        <div className="border-t border-white/10 pt-4 mt-6">
          <div className="flex w-full justify-between items-center">
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5" /> Auto-sync enabled
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose} className="hover:bg-white/5">
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !title.trim()}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {initialEvent ? "Save Changes" : "Schedule"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
