import { widthPercentageToDP as wp, heightPercentageToDP as hp } from 'react-native-responsive-screen';
import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, CheckBox, Divider, Text, makeStyles } from '@rneui/themed';
import { sharedStyles } from 'utils/SharedStyles';
import { Alert, DeviceEventEmitter, Linking, View } from 'react-native';

export default function RegisterCard({navigation, route})
{
    const styles = useStyles();
    const shared = sharedStyles();
    const item = route?.params?.item;

    const [selected, setSelected] = useState(0);

    const onPressDone = () =>
    {
        if(selected !== 0)
        {
            navigation.goBack();
            return;
        }
        DeviceEventEmitter.emit('registerCard', item?.id);
        const note = `Payment for event: ${item?.title}`;
        const price = `${parseFloat(item?.price || '0').toFixed(2)}`;
        const url = `venmo://paycharge?txn=pay&recipients=David-Pollak&amount=${price}&note=${note}`;
        Linking.canOpenURL(url).then(can =>
        {
            if(can)
            {
                Linking.openURL(url)
                .catch(e => console.log(e));
            }
            else
            {
                Alert.alert("Venmo not found", "Unable to direct to venmo for payment", [
                    {text: "Ok", style: 'default', onPress: () => navigation.goBack()}
                ]);
            }
        });
    }

    const PaymentOption = ({name, color, selected, index}) =>
    {
        return (
            <View style={styles.paymentOption(selected === index)}>
                <CheckBox
                    title={name}
                    uncheckedIcon="circle-o"
                    checkedIcon="dot-circle-o"
                    checked={selected === index}
                    onPress={() => setSelected(index)}
                    titleProps={{style: {
                        color: color,
                        fontSize: 18,
                        marginLeft: 10,
                        fontWeight: '600',
                    }}}
                    checkedColor={shared.success.color}
                />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={styles.headerRow}>
                <Button
                    type='clear'
                    onPress={() => navigation.goBack()}
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.black.color}}
                />
                <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
                    <Text style={styles.title}>Order Summary</Text>
                </View>
                <Button
                    disabled
                    type='clear'
                    buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
                    icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.background.backgroundColor}}
                />
            </View>
            <View style={styles.parentView}>
                <View style={styles.box}>
                    <Text style={{fontWeight: '500', fontSize: 16, marginBottom: 5}}>Order Summary</Text>
                    <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                        <Text style={{color: shared.grey2.color}}>Item Total</Text>
                        <Text style={{color: shared.grey2.color}}>
                            ${`${parseFloat(item?.price || '0').toFixed(2)}`}
                            </Text>
                    </View>
                    <Divider style={{marginVertical: 10}} />
                    <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                        <Text style={{fontWeight: '500'}}>To Pay</Text>
                        <Text style={{fontWeight: '500'}}>
                            ${`${parseFloat(item?.price || '0').toFixed(2)}`}
                        </Text>
                    </View>
                </View>
                <Text style={{fontWeight: '500', fontSize: 18, marginVertical: 15}}>Payment Options</Text>
                <PaymentOption
                    index={0}
                    name='Venmo'
                    color='#008CFF'
                    selected={selected}
                />
                <PaymentOption
                    index={1}
                    selected={selected}
                    name='Pay at the store'
                    color={shared.grey2.color}
                />
                <View style={{flex: 1, justifyContent: 'flex-end', marginBottom: 40}}>
                    <Button
                        radius={10}
                        title="Register"
                        onPress={onPressDone}
                        buttonStyle={{height: 50}}
                        titleStyle={{fontWeight: '500'}}
                    />
                </View>
            </View>
        </SafeAreaView>
    );
}

const useStyles = makeStyles(theme => ({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background
    },
    headerRow: {
        marginBottom: 15,
        flexDirection: 'row',
    },
    title: {
        fontSize: 20,
        textAlign: 'center',
    },
    parentView: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 15
    },
    box: {
        padding: 10,
        borderWidth: 1,
        borderRadius: 10,
        borderColor: theme.colors.grey4
    },
    paymentOption: (selected) => ({
        borderWidth: 1,
        borderRadius: 10,
        marginBottom: 10,
        flexDirection: 'row',
        borderColor: selected ? theme.colors.success : theme.colors.grey4
    })
}));