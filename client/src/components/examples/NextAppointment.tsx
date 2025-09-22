import NextAppointment from '../NextAppointment';

export default function NextAppointmentExample() {
  return (
    <NextAppointment
      title="Advanced Mathematics"
      location="Room 204, Mathematics Building"
      startTime="9:00 AM"
      endTime="10:30 AM"
      timeUntil="45 min"
      status="tight"
    />
  );
}