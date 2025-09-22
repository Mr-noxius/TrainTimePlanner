import LocationSettings from '../LocationSettings';

export default function LocationSettingsExample() {
  return (
    <LocationSettings
      homeAddress="123 Oak Street, Amsterdam"
      schoolAddress="University of Amsterdam, Spui 21, Amsterdam"
      onSave={(home, school) => {
        console.log('Locations saved:', { home, school });
      }}
    />
  );
}