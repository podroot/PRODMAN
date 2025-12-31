import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

const Login = () => {
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Handle PIN input - only allow numeric digits, max 4 digits
  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow numeric digits (0-9) and limit to 4 characters
    const numericValue = value.replace(/[^0-9]/g, '').slice(0, 4);
    setPin(numericValue);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate PIN is exactly 4 digits
    if (pin.length !== 4) {
      toast({
        title: "Invalid PIN",
        description: "PIN must be exactly 4 digits",
        variant: "destructive",
      });
      return;
    }

    // Validate PIN contains only digits
    if (!/^\d{4}$/.test(pin)) {
      toast({
        title: "Invalid PIN",
        description: "PIN must contain only numbers (0-9)",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    const result = await login(username, pin);
    
    setIsLoading(false);
    
    if (result.success) {
      navigate("/");
    } else {
      toast({
        title: "Login Failed",
        description: result.error || "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen login-space-bg flex items-center justify-center p-4 relative overflow-hidden" data-login-page="true">
      <div className="absolute inset-0 login-space-stars" />
      <div className="w-full max-w-md space-y-8 relative z-10">
        <div className="text-center space-y-4">
          <div className="flex justify-center relative login-satellite-container" style={{ width: '300px', height: '300px', margin: '0 auto' }}>
            {/* Pixelated satellites around logo - same as SKYROOT, larger size */}
            <div className="skyroot-orbit-container">
              <div className="skyroot-orbit-ring">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="skyroot-satellite">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 100 100"
                      className="realistic-satellite"
                    >
                      {/* Realistic satellite with white lighting */}
                      <defs>
                        <linearGradient id="satelliteBody" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" style={{ stopColor: '#ffffff', stopOpacity: 1 }} />
                          <stop offset="50%" style={{ stopColor: '#e0e0e0', stopOpacity: 1 }} />
                          <stop offset="100%" style={{ stopColor: '#c0c0c0', stopOpacity: 1 }} />
                        </linearGradient>
                        <linearGradient id="satellitePanel" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" style={{ stopColor: '#ffffff', stopOpacity: 0.9 }} />
                          <stop offset="50%" style={{ stopColor: '#f0f0f0', stopOpacity: 0.8 }} />
                          <stop offset="100%" style={{ stopColor: '#ffffff', stopOpacity: 0.9 }} />
                        </linearGradient>
                        <filter id="glow">
                          <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                          <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                          </feMerge>
                        </filter>
                      </defs>
                      {/* Main satellite body - metallic white with lighting */}
                      <ellipse cx="50" cy="50" rx="25" ry="20" fill="url(#satelliteBody)" filter="url(#glow)" />
                      <ellipse cx="50" cy="45" rx="22" ry="18" fill="#ffffff" opacity="0.6" />
                      {/* Solar panels - white with lighting effect */}
                      <rect x="15" y="40" width="12" height="20" rx="2" fill="url(#satellitePanel)" filter="url(#glow)" />
                      <rect x="73" y="40" width="12" height="20" rx="2" fill="url(#satellitePanel)" filter="url(#glow)" />
                      {/* Panel details */}
                      <line x1="18" y1="45" x2="25" y2="45" stroke="#ffffff" strokeWidth="0.5" opacity="0.8" />
                      <line x1="18" y1="50" x2="25" y2="50" stroke="#ffffff" strokeWidth="0.5" opacity="0.8" />
                      <line x1="18" y1="55" x2="25" y2="55" stroke="#ffffff" strokeWidth="0.5" opacity="0.8" />
                      <line x1="76" y1="45" x2="83" y2="45" stroke="#ffffff" strokeWidth="0.5" opacity="0.8" />
                      <line x1="76" y1="50" x2="83" y2="50" stroke="#ffffff" strokeWidth="0.5" opacity="0.8" />
                      <line x1="76" y1="55" x2="83" y2="55" stroke="#ffffff" strokeWidth="0.5" opacity="0.8" />
                      {/* Antenna */}
                      <line x1="50" y1="30" x2="50" y2="25" stroke="#ffffff" strokeWidth="2" filter="url(#glow)" />
                      <circle cx="50" cy="25" r="2" fill="#ffffff" filter="url(#glow)" />
                      {/* Highlight on body */}
                      <ellipse cx="45" cy="45" rx="8" ry="6" fill="#ffffff" opacity="0.4" />
                    </svg>
                  </div>
                ))}
              </div>
            </div>
            <img 
              src="/logo.jpg" 
              alt="ProdMan Logo" 
              className="h-24 w-24 object-contain relative z-10"
              style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
            />
          </div>
          <h1 className="prodman-login-bbh">
            PRODMAN
          </h1>
        </div>

        <Card className="glass relative overflow-hidden bg-white/90 backdrop-blur-md border-white/20">
          <div className="absolute inset-0 login-space-stars opacity-30" />
          <CardHeader className="relative z-10">
            <CardTitle className="text-black">Login</CardTitle>
            <CardDescription className="text-black/70">
              Enter your username and PIN to access your account
            </CardDescription>
          </CardHeader>
          <CardContent className="relative z-10">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-black">Username</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  disabled={isLoading}
                  autoComplete="username"
                  className="bg-black border-gray-600 text-white placeholder:text-gray-400 focus:border-gray-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pin" className="text-black">PIN (4 digits)</Label>
                <Input
                  id="pin"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  value={pin}
                  onChange={handlePinChange}
                  placeholder="Enter 4-digit PIN"
                  maxLength={4}
                  required
                  disabled={isLoading}
                  autoComplete="off"
                  className="font-mono text-center text-lg tracking-widest bg-black border-gray-600 text-white placeholder:text-gray-400 focus:border-gray-400"
                />
                {pin.length > 0 && pin.length < 4 && (
                  <p className="text-xs text-black/70">
                    {4 - pin.length} digit{4 - pin.length !== 1 ? 's' : ''} remaining
                  </p>
                )}
              </div>
              <Button
                type="submit"
                className="w-full bg-gray-900 hover:bg-gray-800 text-white border border-gray-900"
                disabled={isLoading}
              >
                {isLoading ? "Logging in..." : "Login"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;

