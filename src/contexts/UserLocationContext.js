import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { Alert, Linking } from 'react-native';
import { setLocationOnGroup } from 'api/chat';

export const UserLocationContext = createContext();

export const useUserLocation = () => useContext(UserLocationContext);

export const UserLocationProvider = ({ children }) =>
{
  const LOCATION_TASK_NAME = 'background-location-task';
  const shared = sharedStyles();
  const styles = useStyles();

  const lastUpload = useRef(0);
  const foregroundListener = useRef(null);
  const foregroundGranted = useRef(false);
  const backgroundGranted = useRef(false);
  const [location, setLocation] = useState(null);
  const [activeGroups, setActiveGroups] = useState([]);

  useEffect(() =>
  {
    Location.getForegroundPermissionsAsync().then(async res =>
    {
      if(res?.granted)
      {
        foregroundGranted.current = true;
        // const resBG = await Location.getBackgroundPermissionsAsync();
        // backgroundGranted.current = resBG?.granted;
      }
    });
  }, []);

  useEffect(() =>
  {
    if(!location || Date.now() - lastUpload.current <= 5000)
      return;
    for(var i = 0; i < activeGroups?.length; i++)
    {
      if(activeGroups[i]?.id)
      {
        setLocationOnGroup(activeGroups[i]?.id, location?.longitude, location?.latitude, false);
      }
      lastUpload.current = Date.now();
    }
  }, [location, activeGroups]);

  useEffect(() =>
  {
    if(!activeGroups?.length)
    {
      try
      {
        if(foregroundListener.current)
        {
          foregroundListener.current.remove();
          // Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
          // TaskManager.unregisterTaskAsync(LOCATION_TASK_NAME);
        }
      }
      catch(e)
      {
        console.log(e);
      }
    }
  }, [activeGroups]);

  const requestPermissions = async () =>
  {
    var foregroundStatus = null;
    var backgroundStatus = null;
    try
    {
      foregroundStatus = await Location.getForegroundPermissionsAsync();
      if (!foregroundStatus?.granted && foregroundStatus?.canAskAgain)
      {
        foregroundStatus = await Location.requestForegroundPermissionsAsync();
      }
      if (foregroundStatus?.granted)
      {
        foregroundGranted.current = true;

        if(!location)
        {
          const initialLoc = await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Balanced});
          if(initialLoc?.coords)
            setLocation(initialLoc.coords);
        }

        /*backgroundStatus = await Location.getBackgroundPermissionsAsync();
        if (!backgroundStatus?.granted && backgroundStatus?.canAskAgain)
        {
          backgroundStatus = await Location.requestBackgroundPermissionsAsync();
        }
        backgroundGranted.current = backgroundStatus?.granted;*/
        return true;
      }
      else
      {
        Alert.alert("Permission denied", "Please allow location permission", [
          {text: "OK", onPress: () => Linking.openSettings()}
        ]);
        return false;
      }
    }
    catch(e)
    {
      console.log("location request permission error:", e);
    }
    return foregroundStatus?.granted || backgroundStatus?.granted || false;
  };

  const startTracking = async (group_id = '') =>
  {
    if(!group_id?.length)
    {
      console.log("Invalid group id for location tracking");
      return;
    }
    if(activeGroups.find(obj => obj?.id === group_id))
    {
      console.log("Already tracking location");
    }
    else
    {
      if(!foregroundGranted.current)
      {
        stopTracking(group_id);
        return;
      }
      // console.log("Started location tracking for:", group_id);
      setActiveGroups(active => [...active, { id: group_id, shared_at: Date.now() }]);
      try
      {
        if(!foregroundListener.current)
        {
          foregroundListener.current = await Location.watchPositionAsync({
            accuracy: Location.Accuracy.Highest,
            distanceInterval: 2,
            timeInterval: 5000,
          }, loc =>
          {
            if(loc?.coords)
              setLocation(loc.coords);
          });
        }
        if(backgroundGranted.current)
        {
          TaskManager.defineTask(LOCATION_TASK_NAME, ({ data, error }) => {
            if (error) {
              console.log("Location tracking error:", error.message);
              return;
            }
            if (data) {
              console.log("background location data:", data);
              const { locations } = data;
              if(locations?.length)
              {
                // console.log("Location tracking data:", locations[0]?.coords);
                setLocation(locations[0]?.coords);
              }
            }
          });
          await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
            showsBackgroundLocationIndicator: true,
            pausesUpdatesAutomatically: false,
            accuracy: Location.Accuracy.Highest,
            deferredUpdatesInterval: 5000,
            deferredUpdatesDistance: 2,
            foregroundService: {
              notificationTitle: "Background Location",
              notificationBody: "Location updates are running in the background",
              notificationColor: shared.primary.color,
            },
          });
        }
      }
      catch(e)
      {
        console.log(e);
      }
    }
  }

  const stopTracking = async (group_id = '') =>
  {
    if(!group_id?.length)
    {
      console.log("Invalid group id for location tracking");
      return;
    }
    setLocationOnGroup(group_id, 0, 0, true);
    setActiveGroups(active => active?.filter(obj => obj?.id !== group_id));
  }

  return (
    <UserLocationContext.Provider
      value={{
        location,
        activeGroups,
        startTracking,
        stopTracking,
        requestPermissions
      }}
    >
      {children}
    </UserLocationContext.Provider>
  );
};

const useStyles = makeStyles(theme => ({
}));
