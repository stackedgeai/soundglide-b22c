import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Button, Icon, Image, Text } from "@rneui/themed";
import { Platform, View } from "react-native";
import React from "react";
import { sharedStyles } from "utils/SharedStyles";
import { SvgUri } from 'react-native-svg';
import { PNG_MENU, SVG_MENU } from 'utils/global';

export default function PlaceOrderInfo({onClose})
{
    const shared = sharedStyles();

    return (
        <View style={{flex: 1, marginHorizontal: wp(5)}}>
            <View style={{marginBottom: hp(2), flexDirection: 'row', justifyContent: 'space-between'}}>
                <Text style={{fontWeight: '600', fontSize: 22}}>To place an order:</Text>
                <Button
                    type='clear'
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    onPress={() => onClose && onClose()}
                    icon={
                        <Icon
                            name="close"
                            type='ionicon'
                            color={shared.black.color}
                        />
                    }
                />
            </View>
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <Text style={{fontSize: 16}}>1. Click on the menu icon</Text>
                <Button
                    type='clear'
                    containerStyle={{height: 40, width: 40, justifyContent: 'center', alignItems: 'center'}}
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    icon={
                        Platform.OS === "android"
                        ?
                        <Image
                            resizeMode='contain'
                            style={{width: 25, height: 25}}
                            source={{uri: PNG_MENU, cache: 'force-cache'}}
                            placeholderStyle={{backgroundColor: 'transparent'}}
                        />
                        :
                        <SvgUri
                            width={25}
                            height={25}
                            uri={SVG_MENU}
                        />
                    }
                />
            </View>
            <Text style={{fontSize: 16, marginVertical: hp(1.5)}}>2. Message us in the chat what you want</Text>
            <Text style={{fontSize: 16, marginVertical: hp(1.5)}}>3. We will tell you the price</Text>
            <Text style={{fontSize: 16, marginVertical: hp(1.5)}}>
                4. You can then share your address and card by pressing
                <Button
                    size='sm'
                    radius={5}
                    title="Pay Now"
                    titleStyle={{fontSize: 12, fontWeight: '500'}}
                    buttonStyle={{marginLeft: 5, marginTop: 5}}
                />
            </Text>
            <Text style={{fontSize: 16, marginVertical: hp(1.5)}}>5. For pick up no address is required</Text>
        </View>
    );
}