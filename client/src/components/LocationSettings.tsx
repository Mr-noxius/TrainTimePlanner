import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Home, School, MapPin, Save } from "lucide-react";
import { useState } from "react";

interface LocationSettingsProps {
  homeAddress: string;
  schoolAddress: string;
  onSave: (home: string, school: string) => void;
}

export default function LocationSettings({ 
  homeAddress, 
  schoolAddress, 
  onSave 
}: LocationSettingsProps) {
  const [home, setHome] = useState(homeAddress);
  const [school, setSchool] = useState(schoolAddress);

  const handleSave = () => {
    onSave(home, school);
    console.log('Saved locations:', { home, school });
  };

  return (
    <Card className="shadow-md" data-testid="card-location-settings">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" />
          Location Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="home-address" className="flex items-center gap-2">
            <Home className="w-4 h-4" />
            Home Address
          </Label>
          <Input
            id="home-address"
            value={home}
            onChange={(e) => setHome(e.target.value)}
            placeholder="Enter your home address"
            data-testid="input-home-address"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="school-address" className="flex items-center gap-2">
            <School className="w-4 h-4" />
            School Address
          </Label>
          <Input
            id="school-address"
            value={school}
            onChange={(e) => setSchool(e.target.value)}
            placeholder="Enter your school address"
            data-testid="input-school-address"
          />
        </div>

        <Button 
          onClick={handleSave}
          className="w-full"
          data-testid="button-save-locations"
        >
          <Save className="w-4 h-4 mr-2" />
          Save Locations
        </Button>

        <div className="text-sm text-muted-foreground">
          <p>We'll use these addresses to find the nearest train and bus stations and calculate travel times.</p>
        </div>
      </CardContent>
    </Card>
  );
}