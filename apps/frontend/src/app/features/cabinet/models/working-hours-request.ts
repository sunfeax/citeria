import { DayOfWeek } from '../../specialist/models/specialist-detail';

export interface WorkingHoursCreateRequest {
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
}

export interface WorkingHoursUpdateRequest {
  startTime?: string;
  endTime?: string;
  isActive?: boolean;
}
