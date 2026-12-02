'use server'

// Events are always displayed in Paris time, whatever the server time zone is
// (the deployed server runs in UTC). Summer/winter time is handled automatically.
const TIME_ZONE = 'Europe/Paris';

const dayNames = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

// Returns the year/month/day/hour/minute of a date in Paris time, or null if the date is invalid
const getParisDateParts = (date: any) => {
  const dateFormat = new Date(date);
  if (isNaN(dateFormat.getTime())) return null;

  const parts: Record<string, string> = {};
  new Intl.DateTimeFormat('fr-FR', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(dateFormat)
    .forEach(({ type, value }) => { parts[type] = value; });

  return parts;
}

const dateHandler = (date: any) => {
  const parts = getParisDateParts(date);
  if (!parts) return '';

  // Day of the week computed from the Paris calendar date
  const weekday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))).getUTCDay();

  return dayNames[weekday] + " " + Number(parts.day) + '.' + parts.month + '.' + parts.year;
}

const timeHandler = (date: any) => {
  const parts = getParisDateParts(date);
  if (!parts) return '';

  return parts.hour + ':' + parts.minute;
}


export async function getAgenda() {
  const calendar_id = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_ID;
  const api_key = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY;

  // arguments to get 50 latest event from today
  const calendar_url = `https://www.googleapis.com/calendar/v3/calendars/${calendar_id}/events/?key=${api_key}&timeMin=${(new Date()).toISOString()}&maxResults=50&showDeleted=false&singleEvents=true&orderBy=starttime`


  try {
    const calendar_data = await fetch(calendar_url)
    let events = await calendar_data.json()
  
    // Getting only usefull infos
    events = events.items.map((eventObj: any) => ({title: eventObj.summary, description: eventObj.description, cleanDate: dateHandler(eventObj.start.dateTime), cleanTime: timeHandler(eventObj.start.dateTime)}))
    
    // Only way found to group by in pure javascript
    const eventsGroup = events.reduce((eventsGroup: any, event: any) => {
      const date = event.cleanDate
      if (!eventsGroup[date]) {
        eventsGroup[date] = [];
      }
      eventsGroup[date].push(event);
      return eventsGroup;
    }, {});

    const eventsGroupToArray = Object.keys(eventsGroup).map((date) => {
      return {
        date,
        events: eventsGroup[date]
      };
    });

    return eventsGroupToArray
   } catch (err) {
    return err
   }
}