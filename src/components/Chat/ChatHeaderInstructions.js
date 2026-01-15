import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import { Button, Icon, Image, Text, makeStyles } from "@rneui/themed";
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { View } from "react-native";
import React, { useEffect, useState } from "react";
import { sharedStyles } from "utils/SharedStyles";
import { PNG_MENU, getInstructionHideCount, setInstructionHideCount } from 'utils/global';

export default function ChatHeaderInstructions()
{
    const styles = useStyles();
    const shared = sharedStyles();
    const [visible, setVisible] = useState(false);
    const [hideCount, setHideCount] = useState(0);

    useEffect(() =>
    {
        getInstructionHideCount().then(count =>
        {
            setHideCount(count);
            setVisible(count < 3);
        });
    }, []);

    const onPressHide = async () =>
    {
        setVisible(false);
        await setInstructionHideCount(hideCount + 1);
    }
    
    if(!visible)
        return null;

    return (
        <Animated.View
            key={visible}
            entering={FadeIn}
            exiting={FadeOut}
            style={styles.container}
        >
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <Text style={{fontSize: 14}}>1. to get started click on menu icon</Text>
                <Button
                    type='clear'
                    containerStyle={{height: 20, width: 20, marginLeft: 5, justifyContent: 'center', alignItems: 'center'}}
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    icon={
                        <Image
                            resizeMode='contain'
                            style={{width: 20, height: 20}}
                            source={{uri: PNG_MENU, cache: 'force-cache'}}
                            placeholderStyle={{backgroundColor: 'transparent'}}
                        />
                    }
                />
            </View>
            <Text style={{fontSize: 14, marginVertical: 5}}>2. Message us in the chat what you want</Text>
            <Text style={{fontSize: 14, marginVertical: 5}}>3. We will tell you the price and request your cc</Text>
            <Text style={{fontSize: 14, marginVertical: 5}}>
                4. You can then share your address and card by pressing
                <View style={styles.payNowButton}>
                    <Text style={styles.payNowText}>Pay Now</Text>
                </View>
            </Text>
            <Text style={{fontSize: 14, marginVertical: 5}}>5. For pick up no address is required</Text>
            <Button
                type='clear'
                onPress={onPressHide}
                buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                containerStyle={{position: 'absolute', top: 5, right: 5}}
                icon={
                    <Icon
                        name="close"
                        type='ionicon'
                        color={shared.black.color}
                    />
                }
            />
        </Animated.View>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        margin: 14,
        padding: 10,
        borderRadius: 10,
        backgroundColor: theme.colors.chat_item
    },
    payNowButton: {
        borderRadius: 5,
        paddingHorizontal: 5,
        backgroundColor: theme.colors.primary
    },
    payNowText: {
        fontSize: 12,
        color: 'white',
        fontWeight: '500'
    }
}));