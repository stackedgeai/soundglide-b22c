import React, { useEffect, useState } from 'react';
import Mapbox from "@rnmapbox/maps";
import { DeviceEventEmitter, View } from 'react-native';
import { Button, Icon } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';

export default function FullScreenMap({
    route,
    navigation,
    width = '100%',
    height = '100%',
})
{
    const shared = sharedStyles();
    const [location, setLocation] = useState(route?.params?.location);

    useEffect(() =>
    {
        // Mapbox.locationManager.setRequestsAlwaysUse(true);
        // Mapbox.locationManager.start(5);
        // return () => Mapbox.locationManager.stop();
        DeviceEventEmitter.addListener("location_update", str =>
        {
            if(str)
            {
                const data = JSON.parse(str);
                if(data?.group_id && data?.group_id === route?.params?.group_id)
                {
                    setLocation(data);
                }
            }
        });
    }, []);

    return (
        <View style={{flex: 1}}>
            <Mapbox.MapView
                projection='globe'
                zoomEnabled={true}
                logoEnabled={false}
                scrollEnabled={true}
                pitchEnabled={false}
                rotateEnabled={true}
                compassEnabled={false}
                scaleBarEnabled={false}
                attributionEnabled={false}
                styleURL={Mapbox.StyleURL.Light}
                requestDisallowInterceptTouchEvent={true}
                style={{
                    flex: 1,
                    width: width,
                    height: height,
                    alignSelf: 'stretch'
                }}
            >
                <Mapbox.Camera
                    zoomLevel={18}
                    minZoomLevel={1}
                    maxZoomLevel={20}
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
                        size={24}
                        name='my-location'
                        type='material-icons'
                        color={shared.success.color}
                    />
                </Mapbox.MarkerView>
                :
                null
                }
            </Mapbox.MapView>
            <Button
                radius={50}
                onPress={() => navigation.goBack()}
                buttonStyle={{paddingHorizontal: 0, paddingVertical: 0, height: 50, width: 50}}
                containerStyle={{position: 'absolute', top: 10, left: 10}}
                icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.white.color}}
            />
        </View>
    );
}