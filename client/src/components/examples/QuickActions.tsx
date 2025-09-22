import QuickActions from '../QuickActions';

export default function QuickActionsExample() {
  return (
    <QuickActions
      onLeaveNow={() => console.log('Leave now clicked')}
      onFindAlternate={() => console.log('Find alternate route clicked')}
      onSetReminder={() => console.log('Set reminder clicked')}
      hasUrgentAppointment={true}
    />
  );
}