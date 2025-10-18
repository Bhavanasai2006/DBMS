from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta

from functools import wraps
import os
import  random;

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = '9b2ab9bca14758e95f1b50a2fe84a98680d01f553ebdf4a669d5d29047b7f032'

# Database configuration
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'bhalak@258',
    'database': 'BankingManagementSystem'
}

def get_db_connection():
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        return connection
    except Error as e:
        print(f"Error connecting to MySQL: {e}")
        return None

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        try:
            token = token.split()[1] if ' ' in token else token
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
            request.user_data = data
        except:
            return jsonify({'error': 'Token is invalid'}), 401
        return f(*args, **kwargs)
    return decorated

# Routes for HTML pages
@app.route('/')
def index():
    return render_template('login.html')

@app.route('/signup')
def signup_page():
    return render_template('signup.html')

@app.route('/customer/dashboard')
def customer_dashboard():
    return render_template('customer_dashboard.html')

@app.route('/employee/dashboard')
def employee_dashboard():
    return render_template('employee_dashboard.html')


@app.route('/api/login', methods=['POST'])
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)

        if data['role'] == 'customer':
            cursor.execute("SELECT * FROM Customer WHERE Username = %s", (data['username'],))
            user = cursor.fetchone()

            # Direct password comparison (plain text)
            if user and data['password'] == user['password']:
                token = jwt.encode({
                    'user_id': user['CustomerID'],
                    'role': 'customer',
                    'exp': datetime.utcnow() + timedelta(hours=24)
                }, app.config['SECRET_KEY'], algorithm='HS256')

                return jsonify({
                    'token': token,
                    'role': 'customer',
                    'user_id': user['CustomerID'],
                    'name': user['Name']
                })

        elif data['role'] == 'employee':
            cursor.execute("SELECT * FROM Employee WHERE Username = %s", (data['username'],))
            user = cursor.fetchone()

            # Direct password comparison (plain text)
            if user and data['password'] == user['password']:
                token = jwt.encode({
                    'user_id': user['EmployeeID'],
                    'role': 'employee',
                    'branch_id': user['BranchID'],
                    'emp_role': user['Role'],
                    'exp': datetime.utcnow() + timedelta(hours=24)
                }, app.config['SECRET_KEY'], algorithm='HS256')

                return jsonify({
                    'token': token,
                    'role': 'employee',
                    'user_id': user['EmployeeID'],
                    'name': user['Name'],
                    'emp_role': user['Role'],
                    'branch_id': user['BranchID']
                })

        return jsonify({'error': 'Invalid username or password'}), 401

    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()


@app.route('/api/customer/<int:customer_id>/account', methods=['GET'])
@token_required
def get_account(customer_id):
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT 
                c.CustomerID, 
                c.Name, 
                c.DOB, 
                c.Address, 
                c.PhoneNumber, 
                c.Email,
                a.AccountID, 
                a.AccountType, 
                a.Balance, 
                a.Status, 
                a.DateCreated
            FROM Customer c
            JOIN Account a ON c.CustomerID = a.CustomerID
            WHERE c.CustomerID = %s
        """, (customer_id,))
        
        account = cursor.fetchone()
        if account:
            # Convert date fields to string for JSON serialization
            if account['DateCreated']:
                account['DateCreated'] = account['DateCreated'].strftime('%Y-%m-%d')
            if account['DOB']:
                account['DOB'] = account['DOB'].strftime('%Y-%m-%d')
            return jsonify(account)
        
        return jsonify({'error': 'Account not found'}), 404
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    
    finally:
        cursor.close()
        conn.close()


@app.route('/api/customer/<int:customer_id>/transactions', methods=['GET'])
@token_required

def get_transactions(customer_id):
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT 
                t.TransactionID,
                t.AccountID,
                t.Type,
                t.Amount,
                t.TransactionDate,
                t.Remarks
            FROM Transaction t
            JOIN Account a ON t.AccountID = a.AccountID
            WHERE a.CustomerID = %s
            ORDER BY t.TransactionDate DESC
        """, (customer_id,))
        
        transactions = cursor.fetchall()
        for txn in transactions:
            if txn['TransactionDate']:
                txn['TransactionDate'] = txn['TransactionDate'].strftime('%Y-%m-%d %H:%M:%S')
        
        return jsonify(transactions)
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/customer/transfer', methods=['POST'])
@token_required

def transfer_funds():
    data = request.json
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        
        # Get sender account
        cursor.execute("SELECT * FROM Account WHERE AccountID = %s", (data['from_account'],))
        sender = cursor.fetchone()
        
        if not sender:
            return jsonify({'error': 'Sender account not found'}), 404
        
        if sender['Balance'] < data['amount']:
            return jsonify({'error': 'Insufficient balance'}), 400
        
        # Get receiver account
        cursor.execute("SELECT * FROM Account WHERE AccountID = %s", (data['to_account'],))
        receiver = cursor.fetchone()
        
        if not receiver:
            return jsonify({'error': 'Receiver account not found'}), 404
        
        # Deduct from sender
        cursor.execute("UPDATE Account SET Balance = Balance - %s WHERE AccountID = %s",
                      (data['amount'], data['from_account']))
        
        # Add to receiver
        cursor.execute("UPDATE Account SET Balance = Balance + %s WHERE AccountID = %s",
                      (data['amount'], data['to_account']))
        
        now = datetime.now()
        
        # Record sender transaction
        cursor.execute("""
            INSERT INTO Transaction (AccountID, TransactionDate, Type, Amount, Remarks)
            VALUES (%s, %s, %s, %s, %s)
        """, (data['from_account'], now, 'Transfer', -data['amount'], 
              f"Transfer to Account {data['to_account']}"))
        
        # Record receiver transaction
        cursor.execute("""
            INSERT INTO Transaction (AccountID, TransactionDate, Type, Amount, Remarks)
            VALUES (%s, %s, %s, %s, %s)
        """, (data['to_account'], now, 'Transfer', data['amount'], 
              f"Transfer from Account {data['from_account']}"))
        
        conn.commit()
        
        return jsonify({'message': 'Transfer successful'}), 200
        
    except Error as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()
        

@app.route('/api/customer/<int:customer_id>/cards', methods=['GET'])
@token_required
def get_cards(customer_id):
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT c.*
            FROM Card c
            JOIN Account a ON c.AccountID = a.AccountID
            WHERE a.CustomerID = %s
        """, (customer_id,))
        
        cards = cursor.fetchall()
        for card in cards:
            card['IssueDate'] = card['IssueDate'].strftime('%Y-%m-%d')
            card['ExpiryDate'] = card['ExpiryDate'].strftime('%Y-%m-%d')
        
        return jsonify(cards)
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()


@app.route('/api/customer/request_card', methods=['POST'])
@token_required
def request_card():
    data = request.json
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)

        # Generate random card number and CVV
        card_number = ''.join([str(random.randint(0, 9)) for _ in range(16)])
        cvv = ''.join([str(random.randint(0, 9)) for _ in range(3)])

        # Insert card with 'Pending' status
        cursor.execute("""
            INSERT INTO Card (AccountID, CardType, CardNumber, CVV, IssueDate, 
                              ExpiryDate, Status, CardLimit, CurrentOutstanding, DailyLimit)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            data['account_id'],
            data['card_type'],
            card_number,
            cvv,
            datetime.now().date(),
            (datetime.now() + timedelta(days=1825)).date(),  # 5-year validity
            'Pending',                                       # Will be changed to Active after approval
            data.get('card_limit', 50000),
            data.get('current_outstanding', 0),
            data.get('daily_limit', 10000)
        ))

        conn.commit()
        return jsonify({'message': 'Card request submitted successfully', 'CardNumber': card_number}), 201

    except Error as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        conn.close()

@app.route('/api/card/<int:card_id>/bill', methods=['GET'])
@token_required
def get_card_bill(card_id):
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT * FROM CreditCardBilling
            WHERE CardID = %s
            ORDER BY BillingEnd DESC
        """, (card_id,))

        bills = cursor.fetchall()
        if not bills:
            return jsonify({'message': 'No billing records found for this card'}), 404

        for bill in bills:
            bill['BillingStart'] = bill['BillingStart'].strftime('%Y-%m-%d')
            bill['BillingEnd'] = bill['BillingEnd'].strftime('%Y-%m-%d')
            bill['DueDate'] = bill['DueDate'].strftime('%Y-%m-%d')

        return jsonify(bills), 200

    except Error as e:
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        conn.close()



@app.route('/api/employee/<int:employee_id>/profile', methods=['GET'])
@token_required
def get_employee_profile(employee_id):
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT e.*, b.BranchName, b.Location
            FROM Employee e
            JOIN Branch b ON e.BranchID = b.BranchID
            WHERE e.EmployeeID = %s
        """, (employee_id,))
        
        profile = cursor.fetchone()
        if profile:
            return jsonify(profile), 200
        else:
            return jsonify({'error': 'Profile not found'}), 404
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    
    finally:
        cursor.close()
        conn.close()


@app.route('/api/employee/create_account', methods=['POST'])
@token_required
def create_account():
    data = request.json
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        
        # Check if username or email already exists
        cursor.execute("SELECT * FROM Customer WHERE Username = %s OR Email = %s",
                       (data['username'], data['email']))
        if cursor.fetchone():
            return jsonify({'error': 'Username or email already exists'}), 400
        
        # Create customer
        cursor.execute("""
            INSERT INTO Customer (Name, DOB, Address, PhoneNumber, Email, AadharNumber, Username, password)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            data['name'],
            data['dob'],
            data['address'],
            data['phone_number'],
            data['email'],
            data['aadhar_number'],
            data['username'],
            data['password']
        ))
        
        customer_id = cursor.lastrowid
        
        # Create account linked to customer
        cursor.execute("""
            INSERT INTO Account (CustomerID, BranchID, AccountType, Balance, Status, DateCreated)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            customer_id,
            data['branch_id'],
            data['account_type'],
            data.get('initial_balance', 0.00),
            'Active',
            datetime.now().date()
        ))
        
        account_id = cursor.lastrowid
        
        conn.commit()

        return jsonify({
            'message': 'Account created successfully',
            'customer_id': customer_id,
            'account_id': account_id
        }), 201

    except Error as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        conn.close()

@app.route('/api/employee/transaction', methods=['POST'])
@token_required
def employee_transaction():
    data = request.json
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        
        # Get account
        cursor.execute("SELECT * FROM Account WHERE AccountID = %s", (data['account_id'],))
        account = cursor.fetchone()
        
        if not account:
            return jsonify({'error': 'Account not found'}), 404
        
        if data['type'] == 'Withdrawal' and account['Balance'] < data['amount']:
            return jsonify({'error': 'Insufficient balance'}), 400
        
        # Update balance
        if data['type'] == 'Deposit':
            cursor.execute("UPDATE Account SET Balance = Balance + %s WHERE AccountID = %s",
                           (data['amount'], data['account_id']))
        else:
            cursor.execute("UPDATE Account SET Balance = Balance - %s WHERE AccountID = %s",
                           (data['amount'], data['account_id']))
        
        # Record transaction
        cursor.execute("""
            INSERT INTO Transaction (AccountID, Date, Type, Amount, Description)
            VALUES (%s, %s, %s, %s, %s)
        """, (data['account_id'], datetime.now(), data['type'], data['amount'], 
              data.get('description', '')))
        
        conn.commit()
        
        return jsonify({'message': f'{data["type"]} successful'}), 200
        
    except Error as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()


@app.route('/api/employee/cards', methods=['GET'])
@token_required
def get_pending_cards():
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT c.*, cu.Name AS Customer_Name, cu.CustomerID
            FROM Card c
            JOIN Account a ON c.AccountID = a.AccountID
            JOIN Customer cu ON a.CustomerID = cu.CustomerID
            WHERE c.Status = 'Pending'
        """)
        
        cards = cursor.fetchall()
        for card in cards:
            card['IssueDate'] = card['IssueDate'].strftime('%Y-%m-%d')
            card['ExpiryDate'] = card['ExpiryDate'].strftime('%Y-%m-%d')
        
        return jsonify(cards)
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()



@app.route('/api/employee/cards/<int:card_id>/approve', methods=['PUT'])
@token_required
def approve_card(card_id):
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("UPDATE Card SET Status = 'Active' WHERE CardID = %s", (card_id,))
        conn.commit()
        
        return jsonify({'message': 'Card approved successfully'}), 200
        
    except Error as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/employee/cards/<int:card_id>/block', methods=['PUT'])
@token_required
def block_card(card_id):
    data = request.json
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        status = data.get('status', 'Blocked')
        
        cursor.execute("UPDATE Card SET Status = %s WHERE CardID = %s", (status, card_id))
        conn.commit()
        
        return jsonify({'message': f'Card {status.lower()} successfully'}), 200

    except Error as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500

    finally:
        cursor.close()
        conn.close()


# @app.route('/api/employee/reports', methods=['GET'])
# @token_required
# def get_reports():
#     conn = get_db_connection()
#     if not conn:
#         return jsonify({'error': 'Database connection failed'}), 500

#     try:
#         cursor = conn.cursor(dictionary=True)
        
#         # Total active accounts
#         cursor.execute("SELECT COUNT(*) AS total FROM Account WHERE Status = 'Active'")
#         total_accounts = cursor.fetchone()['total']
        
#         # Total transactions
#         cursor.execute("SELECT COUNT(*) AS total FROM Transaction")
#         total_transactions = cursor.fetchone()['total']
        
#         # Branch summary
#         cursor.execute("""
#             SELECT b.BranchName, COUNT(a.AccountID) AS account_count, 
#                    COALESCE(SUM(a.Balance), 0) AS total_balance
#             FROM Branch b
#             LEFT JOIN Account a ON b.BranchID = a.BranchID
#             GROUP BY b.BranchID, b.BranchName
#         """)
#         branch_summary = cursor.fetchall()
        
#         return jsonify({
#             'total_accounts': total_accounts,
#             'total_transactions': total_transactions,
#             'branch_summary': branch_summary
#         })
        
#     except Error as e:
#         return jsonify({'error': str(e)}), 500
#     finally:
#         cursor.close()
#         conn.close()
@app.route('/api/employee/branch/<int:branch_id>/reports', methods=['GET'])
@token_required
def get_branch_reports(branch_id):
    """Get detailed reports for a specific branch"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        
        # Get branch name
        cursor.execute("SELECT BranchName FROM Branch WHERE BranchID = %s", (branch_id,))
        branch_info = cursor.fetchone()
        branch_name = branch_info['BranchName'] if branch_info else 'Unknown Branch'
        
        # Get all accounts for this branch with customer details
        cursor.execute("""
            SELECT 
                a.AccountID,
                a.AccountType,
                a.Balance,
                a.Status,
                a.DateCreated,
                c.Name AS CustomerName,
                c.CustomerID
            FROM Account a
            JOIN Customer c ON a.CustomerID = c.CustomerID
            WHERE a.BranchID = %s
            ORDER BY a.DateCreated DESC
        """, (branch_id,))
        
        accounts = cursor.fetchall()
        
        # Format dates
        for account in accounts:
            if account['DateCreated']:
                account['DateCreated'] = account['DateCreated'].strftime('%Y-%m-%d')
        
        # Calculate totals
        total_accounts = len(accounts)
        total_balance = sum(account['Balance'] for account in accounts)
        
        # Get transaction count
        cursor.execute("""
            SELECT COUNT(*) AS total 
            FROM Transaction t
            JOIN Account a ON t.AccountID = a.AccountID
            WHERE a.BranchID = %s
        """, (branch_id,))
        total_transactions = cursor.fetchone()['total']
        
        return jsonify({
            'branch_name': branch_name,
            'total_accounts': total_accounts,
            'total_balance': total_balance,
            'total_transactions': total_transactions,
            'accounts': accounts
        })
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()
@app.route('/api/employee/branch/<int:branch_id>/stats', methods=['GET'])
@token_required
def get_branch_stats(branch_id):
    """Get statistics for a specific branch"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        
        # Total active accounts in this branch
        cursor.execute("""
            SELECT COUNT(*) AS total 
            FROM Account 
            WHERE BranchID = %s AND Status = 'Active'
        """, (branch_id,))
        total_accounts = cursor.fetchone()['total']
        
        # Total transactions for accounts in this branch
        cursor.execute("""
            SELECT COUNT(*) AS total 
            FROM Transaction t
            JOIN Account a ON t.AccountID = a.AccountID
            WHERE a.BranchID = %s
        """, (branch_id,))
        total_transactions = cursor.fetchone()['total']
        
        return jsonify({
            'total_accounts': total_accounts,
            'total_transactions': total_transactions
        })
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/employee/search_customer', methods=['GET'])
@token_required
def search_customer():
    search_term = request.args.get('term', '')
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500

    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT c.*, a.AccountID, a.Balance, a.AccountType
            FROM Customer c
            JOIN Account a ON c.CustomerID = a.CustomerID
            WHERE c.Name LIKE %s 
               OR c.CustomerID = %s 
               OR a.AccountID = %s
        """, (
            f'%{search_term}%', 
            search_term if search_term.isdigit() else 0, 
            search_term if search_term.isdigit() else 0
        ))
        
        customers = cursor.fetchall()
        for customer in customers:
            customer['DOB'] = customer['DOB'].strftime('%Y-%m-%d')
        
        return jsonify(customers)
        
    except Error as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

        
if __name__ == '__main__':
    app.run(debug=True, port=5000)