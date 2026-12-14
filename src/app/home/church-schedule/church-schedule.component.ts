import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { IChurchServiceAgenda } from '../interfaces/church-service-agenda.interface';
import { ChurchAgendaService } from '../services/church-agenda.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule],
  selector: 'app-church-schedule',
  templateUrl: './church-schedule.component.html',
  styleUrls: ['./church-schedule.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
})
export class ChurchScheduleComponent {
  protected readonly agenda = inject(ChurchAgendaService);

  protected get timeLabel(): string {
    return this.agenda.isDaylightSaving
      ? $localize`:@@schedule.time.summer:Лятно часово време`
      : $localize`:@@schedule.time.winter:Зимно часово време`;
  }

  protected timeRange(service: IChurchServiceAgenda): string {
    const start = service.time.startHour;
    const end = service.time.endHour;
    return $localize`:@@schedule.time.range:От ${start}:start: до ${end}:end: часа`;
  }

  protected trackByIndex(index: number): number {
    return index;
  }
}
