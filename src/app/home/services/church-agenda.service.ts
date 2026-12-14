import { Injectable, inject } from '@angular/core';
import moment from 'moment-timezone';

import { CurrentQuarterService } from '../../sabbath-school/current-quarter.service';
import { CHURCH_TIME_ZONE } from '../../shared/constants/church-time';
import { IChurchServiceAgenda } from '../interfaces/church-service-agenda.interface';
import serviceTimesJson from '../agenda/service-times.json';
import serviceTimesDSTJson from '../agenda/service-times-dst.json';
import { WorshipTimeService } from './worship-time.service';

type ServiceTimeKey =
  | 'fridayEveningSermonStart'
  | 'fridayEveningSermonEnd'
  | 'saturdayMorningSchoolStart'
  | 'saturdayMorningSchoolEnd'
  | 'saturdayMorningSermonStart'
  | 'saturdayMorningSermonEnd'
  | 'saturdayMorningStreamStart'
  | 'saturdayMorningStreamEnd'
  | 'saturdayEveningSermonStart'
  | 'saturdayEveningSermonEnd';

type ServiceTimes = Record<ServiceTimeKey, number[]>;

const serviceTimes = serviceTimesJson as ServiceTimes;
const serviceTimesDST = serviceTimesDSTJson as ServiceTimes;

const FRIDAY_EVENING = $localize`:@@agenda.fridayEvening:Петък вечер`;
const SATURDAY_MORNING = $localize`:@@agenda.saturdayMorning:Събота сутрин`;
const SATURDAY_EVENING = $localize`:@@agenda.saturdayEvening:Събота вечер`;
const PRAYER_SERVICE = $localize`:@@agenda.prayerService:Богослужение и молитвен час`;
const SABBATH_SCHOOL_LEAD = $localize`:@@agenda.sabbathSchool.lead:Групова дискусия върху`;
const SABBATH_SCHOOL_LINK = $localize`:@@agenda.sabbathSchool.link:съботно училищния урок`;
const CENTRAL_SERVICE = $localize`:@@agenda.centralService:Централно богослужение`;

@Injectable()
export class ChurchAgendaService {
  private readonly worshipTimeService = inject(WorshipTimeService);
  private readonly quarterService = inject(CurrentQuarterService);

  readonly isDaylightSaving = this.worshipTimeService.isDaylightSaving();

  private readonly agenda = this.buildAgenda();

  readonly saturdayMorningStreamStartTime = this.agenda.saturdayMorningStreamStart.format('HH:mm');

  readonly sabbathSchoolStartTime = this.agenda.saturdayMorningSchoolStart.format('HH:mm');

  readonly centralServiceStartTime = this.agenda.saturdayMorningSermonStart.format('HH:mm');

  readonly churchServiceAgenda = this.buildChurchServiceAgenda();

  isLiveNow(now: moment.Moment = moment().tz(CHURCH_TIME_ZONE)): boolean {
    if (now.day() !== 6) {
      return false;
    }

    const start = this.atAgendaTime(now, this.agenda.saturdayMorningStreamStart);
    const end = this.atAgendaTime(now, this.agenda.saturdayMorningStreamEnd);

    return now.isBetween(start, end, null, '[]');
  }

  private atAgendaTime(now: moment.Moment, time: moment.Moment): moment.Moment {
    return now.clone().startOf('day').hour(time.hour()).minute(time.minute());
  }

  private buildAgenda(): Record<ServiceTimeKey, moment.Moment> {
    const times = this.isDaylightSaving ? serviceTimesDST : serviceTimes;
    return Object.fromEntries(
      (Object.keys(times) as ServiceTimeKey[]).map((key) => [
        key,
        this.worshipTimeService.getTime(times[key][0], times[key][1]),
      ]),
    ) as Record<ServiceTimeKey, moment.Moment>;
  }

  private buildChurchServiceAgenda(): IChurchServiceAgenda[] {
    return [
      this.agendaItem(
        FRIDAY_EVENING,
        PRAYER_SERVICE,
        this.agenda.fridayEveningSermonStart,
        this.agenda.fridayEveningSermonEnd,
        'fas fa-book',
      ),
      this.agendaItem(
        SATURDAY_MORNING,
        SABBATH_SCHOOL_LEAD,
        this.agenda.saturdayMorningSchoolStart,
        this.agenda.saturdayMorningSchoolEnd,
        'fas fa-comments',
        {
          routerLink: ['/sabbath-school', this.quarterService.yearAndQuarter()],
          label: SABBATH_SCHOOL_LINK,
        },
      ),
      this.agendaItem(
        SATURDAY_MORNING,
        CENTRAL_SERVICE,
        this.agenda.saturdayMorningSermonStart,
        this.agenda.saturdayMorningSermonEnd,
        'fas fa-book-open',
      ),
      this.agendaItem(
        SATURDAY_EVENING,
        PRAYER_SERVICE,
        this.agenda.saturdayEveningSermonStart,
        this.agenda.saturdayEveningSermonEnd,
        'fas fa-user-friends',
      ),
    ];
  }

  private agendaItem(
    day: string,
    label: string,
    start: moment.Moment,
    end: moment.Moment,
    icon: string,
    link?: IChurchServiceAgenda['link'],
  ): IChurchServiceAgenda {
    return {
      day,
      label,
      ...(link ? { link } : {}),
      time: { startHour: start.format('HH:mm'), endHour: end.format('HH:mm') },
      icon,
    };
  }
}
