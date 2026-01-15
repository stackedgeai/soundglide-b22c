import * as Contacts from 'expo-contacts';
import React, { useEffect, useState, useContext} from 'react';
import {
  Alert,
  FlatList,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button, Divider, makeStyles } from '@rneui/themed';
import { SafeAreaView } from 'react-native-safe-area-context';
import GlobalContext from 'contexts/GlobalContext';
import { sharedStyles } from 'utils/SharedStyles';
import * as SMS from 'expo-sms';

export default function InviteScreen({navigation})
{
  const styles = useStyles();
  const shared = sharedStyles();
  const globals = useContext(GlobalContext);
  const [contacts, setContacts] = useState([]);
  const [searchValue, setSearchValue] = useState('');
  const [error, setError] = useState(null);
  const inviteLink = 'https://soundglide.page.link/download';
  const inviteMessage = `Hey, join me on the Soundglide app.\n${inviteLink}`;

  useEffect(() =>
  {
    loadContacts();
  }, []);

  const loadContacts = async () =>
  {
    try
    {
      const { status } = await Contacts.requestPermissionsAsync();
      console.log('Permission status:', status); // Logging the permission status
      if (status === 'granted')
      {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
        });

        if (data.length > 0)
        {
          const sortedData = data.sort((a, b) =>
          {
            const nameA = a.name || ''; // if undefined, use an empty string
            const nameB = b.name || '';
            return nameA.localeCompare(nameB);
          });

          setContacts(sortedData);
        }
      }
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to load contacts.');
    }
  };

  const getEmailLink = (contact) =>
  {
    if(!contact?.emails?.length)
      return '';
    const email = contact.emails[0].email;
    return `mailto:${email}?subject=Soundglide Invite&body=${inviteMessage}`;
  };

  const getSMSLink = (contact) =>
  {
    if(!contact?.phoneNumbers?.length)
      return '';
    const phoneNumber = contact.phoneNumbers[0].number;
    return `sms:${phoneNumber}&body=${inviteMessage}`;
  };

  const sendEmailInvite = (contact) =>
  {
    if (contact?.emails?.length)
    {
      const link = getEmailLink(contact);
      Linking.openURL(link).catch((err) =>
      {
        console.log(err);
        alert('Failed to send email. Please check device permissions.');
      });
    }
    else
    {
      alert(`${contact.name} does not have an email address saved.`);
    }
  };

  const sendSMSInvite = async (contact) =>
  {
    if (contact?.phoneNumbers?.length)
    {
      const isAvailable = await SMS.isAvailableAsync();
      if(isAvailable)
      {
        const phoneNumber = contact.phoneNumbers[0].number;
        const { result } = await SMS.sendSMSAsync(
          [phoneNumber],
          inviteMessage
        );
        console.log(result);
      }
      else
      {
        console.log("SMS not available.");
        const link = getSMSLink(contact);
        Linking.openURL(link).catch((err) =>
        {
          console.log(err);
          alert('Failed to send SMS. Please check device permissions.');
        });
      }
    }
    else
    {
      alert(`${contact.name} does not have a phone number saved.`);
    }
  };

  const onPressInvite = async (contact) =>
  {
    const link = getEmailLink(contact);
    if(!link)
    {
      sendSMSInvite(contact);
      return;
    }
    const canOpenEmail = await Linking.canOpenURL(link);
    if(!canOpenEmail)
    {
      sendSMSInvite(contact);
      return;
    }
    if(contact?.phoneNumbers?.length && contact?.emails?.length)
    {
      Alert.alert(
        "Invite options",
        "Choose between sending a message or an email",
        [
          {
            text: "Email",
            onPress: () => sendEmailInvite(contact)
          },
          {
            text: "Message",
            onPress: () => sendSMSInvite(contact)
          }
        ]
      );
    }
    else if(contact?.phoneNumbers?.length)
    {
      sendSMSInvite(contact);
    }
    else if(contact?.emails?.length)
    {
      sendEmailInvite(contact);
    }
  };

  const renderContact = ({ item }) => (
    <View style={styles.row}>
      <View style={{flex: 1}}>
        <Text numberOfLines={2} ellipsizeMode='tail' style={{fontWeight: '500'}}>
          {item.name}
        </Text>
      </View>
      <View style={{flex: 2, marginHorizontal: 10}}>
        <Text>{item.phoneNumbers?.[0]?.number || ''}</Text>
        {
        item.emails?.[0]?.email?.length
        ? <Text>{item.emails?.[0]?.email || ''}</Text>
        : null
        }
      </View>
      <View style={{flex: 0}}>
        <TouchableOpacity onPress={() => onPressInvite(item)}>
          <Text style={styles.inviteBtn}>Invite</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const filteredContacts = contacts.filter((contact) =>
    (contact.name || '').toLowerCase().includes(searchValue.toLowerCase()),
  );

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
          <Text style={styles.title}>Invite Friends</Text>
        </View>
        <Button
          disabled
          type='clear'
          buttonStyle={{paddingHorizontal: 0, paddingVertical: 0}}
          icon={{size: 30, type: 'ionicon', name: 'chevron-back', color: shared.background.backgroundColor}}
        />
      </View>
      <TextInput
        style={styles.searchInput}
        placeholder="Search"
        value={searchValue}
        cursorColor={shared.primary.color}
        selectionColor={shared.primary.color}
        placeholderTextColor={shared.grey2.color}
        onChangeText={(text) => setSearchValue(text)}
      />
      {error && (
        <View style={{flex: 1, justifyContent: 'center'}}>
          <Text style={styles.errorMessage}>{error}</Text>
        </View>
      )}
      {filteredContacts.length === 0 && !error && (
        <View style={{flex: 1, justifyContent: 'center'}}>
          <Text style={styles.emptyState}>No contacts found.</Text>
        </View>
      )}
      <FlatList
        data={filteredContacts}
        renderItem={renderContact}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <Divider />}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles(theme => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  title: {
    fontSize: 20,
    textAlign: 'center',
  },
  headerRow: {
    marginBottom: 15,
    flexDirection: 'row',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    margin: 20,
  },
  inviteBtn: {
    fontWeight: '500',
    color: theme.colors.primary,
  },
  searchInput: {
    padding: 10,
    borderWidth: 1,
    borderRadius: 5,
    marginHorizontal: 20,
    borderColor: theme.colors.grey5,
    backgroundColor: theme.colors.list_item,
  },
  errorMessage: {
    color: 'red',
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyState: {
    textAlign: 'center',
    color: '#888',
    marginBottom: 20,
  },
}));