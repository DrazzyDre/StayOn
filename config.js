/* StayOn site settings. This is the only file you need to edit after copying the site to your host.

   feedback.endpoint  Address of a form-to-email service that accepts a JSON POST (for example Web3Forms or Formspree).
   feedback.fields    Extra fields that service needs, such as its access key. These are public by design.
   feedback.email     Fallback: if no endpoint is set, the visitor's own email app opens addressed to this.
   analytics.goatcounter  Your GoatCounter code (the first part of yourcode.goatcounter.com). Leave empty for no visit counting.
   credit             Optional line shown in the footer, such as "A hobby project by ...". */
window.STAYON_CONFIG={
 feedback:{endpoint:'https://api.web3forms.com/submit',fields:{access_key:'a91cacc3-5522-4cc2-a828-44d861b7d07d'},email:''},
 analytics:{goatcounter:'stayon'},
 credit:''
};
