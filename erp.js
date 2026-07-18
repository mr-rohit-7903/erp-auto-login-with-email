export default class ERP {
  constructor(roll) {
    this.username = roll || '';
    this.password = '';
    this.securityQuestions = {};
    this.onGetSecurityQues = (question) => {
      console.log('Question fetched:', question);
    };
  }

  async getAllSecurityQues() {
    if (Object.keys(this.securityQuestions).length >= 3) {
      return Object.keys(this.securityQuestions);
    }

    let question;
    try {
      question = await this.getSecurityQues(this.username);
    } catch (error) {
      console.error(error);
      return false;
    }

    if (question === 'FALSE') {
      console.error(new Error('Invalid username'));
      return false;
    }

    if (Object.keys(this.securityQuestions).length < 3) {
      if (!Object.keys(this.securityQuestions).includes(question)) {
        this.onGetSecurityQues(question);
        this.securityQuestions[question] = '';
      }
      // Recursive call to get next question
      await this.getAllSecurityQues();
    }

    return Object.keys(this.securityQuestions);
  }

  async getSecurityQues(iitkgpLoginId) {
    if (!iitkgpLoginId) {
      throw new Error('Please provide login id');
    }

    const url = 'https://erp.iitkgp.ac.in/SSOAdministration/getSecurityQues.htm';
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: `user_id=${encodeURIComponent(iitkgpLoginId)}`
    });

    if (response.ok && response.status === 200) {
      const text = await response.text();
      return text.trim();
    }

    throw new Error('API returned status: ' + response.status);
  }
}
