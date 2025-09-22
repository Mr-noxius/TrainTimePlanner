import CalendarConnection from '../CalendarConnection';

export default function CalendarConnectionExample() {
  return (
    <CalendarConnection
      isConnected={true}
      lastSync="2 minutes ago"
      nextSync="in 28 minutes"
      eventsCount={12}
      onConnect={() => console.log('Connect to Outlook clicked')}
      onSync={() => console.log('Sync now clicked')}
    />
  );
}