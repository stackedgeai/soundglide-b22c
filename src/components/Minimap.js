import React, { useEffect } from 'react';
import Mapbox from "@rnmapbox/maps";
import { Icon } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { setLocationOnGroup } from 'api/chat';
import { DeviceEventEmitter } from 'react-native';

export default function Minimap({
    // id,
    group_id,
    navigation,
    width = '100%',
    height = '100%',
    location = null,
    zoomEnabled = false,
    scrollEnabled = false,
})
{
    const shared = sharedStyles();

    useEffect(() =>
    {
        // Mapbox.locationManager.setRequestsAlwaysUse(true);
        // Mapbox.locationManager.start(5);
        // return () => Mapbox.locationManager.stop();
    }, []);

    useEffect(() =>
    {
        if(location)
        {
            DeviceEventEmitter.emit("location_update", JSON.stringify({
                group_id: group_id,
                ...location
            }));
        }
    },
    [location]);

    const saveLocation = location =>
    {
        // if(id && group_id && location)
            // setLocationOnGroup(id, group_id, location?.longitude, location?.latitude, false);
    }

    return (
        <Mapbox.MapView
            projection='globe'
            logoEnabled={false}
            pitchEnabled={false}
            rotateEnabled={false}
            compassEnabled={false}
            scaleBarEnabled={false}
            attributionEnabled={false}
            zoomEnabled={zoomEnabled}
            scrollEnabled={scrollEnabled}
            styleURL={Mapbox.StyleURL.Light}
            requestDisallowInterceptTouchEvent={true}
            onPress={() => navigation && navigation.navigate("Track Location", {
                location: location,
                group_id: group_id
            })}
            style={{
                flex: 1,
                width: width,
                height: height,
                alignSelf: 'stretch'
            }}
        >
            <Mapbox.Camera
                zoomLevel={16}
                animationMode="flyTo"
                animationDuration={3000}
                centerCoordinate={[location?.lon || 0, location?.lat || 0]}
            />
            {
            location
            ?
            <Mapbox.MarkerView
                coordinate={[location?.lon, location?.lat]}
            >
                <Icon
                    size={22}
                    name='my-location'
                    type='material-icons'
                    color={shared.success.color}
                />
            </Mapbox.MarkerView>
            :
            null
            }
        </Mapbox.MapView>
    );
}