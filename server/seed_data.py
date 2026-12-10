
from database import SessionLocal
from models import Subject, Quiz, Question, AnswerOption


# The account that owns the demonstration quizzes
CREATOR_ID = 1


# Question format:
# (question_type, question_text, options)
# Each option is (option_text, is_correct)

quiz_data = [
    {
        "title": "Demo: Python Programming Fundamentals",
        "subject": "Computer Science",
        "description": "Introduction to Python programming concepts.",
        "is_public": True,
        "duration": 20,
        "questions": [
            ("single_choice", "Which keyword defines a function in Python?",
             [("func", False), ("def", True), ("function", False), ("define", False)]),

            ("single_choice", "Which data type stores True or False?",
             [("String", False), ("Integer", False), ("Boolean", True), ("Float", False)]),

            ("multiple_choice", "Which of these are Python collection types?",
             [("List", True), ("Tuple", True), ("Dictionary", True), ("Character", False)]),

            ("single_choice", "What is the output of print(2 ** 3)?",
             [("6", False), ("8", True), ("9", False), ("5", False)]),

            ("single_choice", "Which symbol starts a comment in Python?",
             [("//", False), ("<!--", False), ("#", True), ("@", False)]),
        ],
    },
    {
        "title": "Demo: Data Structures and Algorithms",
        "subject": "Computer Science",
        "description": "Fundamental data structures and algorithm concepts.",
        "is_public": True,
        "duration": 30,
        "questions": [
            ("single_choice", "Which data structure follows FIFO?",
             [("Stack", False), ("Queue", True), ("Tree", False), ("Graph", False)]),

            ("single_choice", "Which data structure follows LIFO?",
             [("Queue", False), ("Stack", True), ("Array", False), ("Linked List", False)]),

            ("multiple_choice", "Which are linear data structures?",
             [("Array", True), ("Linked List", True), ("Stack", True), ("Binary Tree", False)]),

            ("single_choice", "What is the average time complexity of binary search?",
             [("O(n)", False), ("O(log n)", True), ("O(n²)", False), ("O(1)", False)]),

            ("single_choice", "Which structure represents hierarchical relationships?",
             [("Queue", False), ("Stack", False), ("Tree", True), ("Array", False)]),
        ],
    },
    {
        "title": "Demo: Mathematics Fundamentals",
        "subject": "Mathematics",
        "description": "Arithmetic, algebra and basic mathematical reasoning.",
        "is_public": True,
        "duration": 20,
        "questions": [
            ("single_choice", "What is 15 × 8?",
             [("100", False), ("110", False), ("120", True), ("130", False)]),

            ("single_choice", "Solve for x: 2x + 6 = 16.",
             [("4", False), ("5", True), ("6", False), ("8", False)]),

            ("multiple_choice", "Which numbers are prime?",
             [("2", True), ("3", True), ("9", False), ("11", True)]),

            ("single_choice", "What is the square root of 144?",
             [("10", False), ("11", False), ("12", True), ("14", False)]),

            ("single_choice", "What is 25% of 200?",
             [("25", False), ("40", False), ("50", True), ("75", False)]),
        ],
    },
    {
        "title": "Demo: Human Biology",
        "subject": "Biology",
        "description": "Cells, organs and fundamental human biology.",
        "is_public": True,
        "duration": 25,
        "questions": [
            ("single_choice", "Which organelle produces most cellular ATP?",
             [("Nucleus", False), ("Mitochondrion", True), ("Ribosome", False), ("Golgi apparatus", False)]),

            ("single_choice", "Which molecule carries genetic information?",
             [("ATP", False), ("DNA", True), ("Glucose", False), ("Lipid", False)]),

            ("multiple_choice", "Which are components of blood?",
             [("Red blood cells", True), ("White blood cells", True), ("Platelets", True), ("Neurons", False)]),

            ("single_choice", "Which organ pumps blood around the body?",
             [("Liver", False), ("Kidney", False), ("Heart", True), ("Lung", False)]),

            ("single_choice", "How many chambers does the human heart have?",
             [("Two", False), ("Three", False), ("Four", True), ("Five", False)]),
        ],
    },
    {
        "title": "Demo: General Knowledge Challenge",
        "subject": "General Knowledge",
        "description": "Geography, science, history and general knowledge.",
        "is_public": True,
        "duration": 15,
        "questions": [
            ("single_choice", "What is the capital of Nigeria?",
             [("Lagos", False), ("Abuja", True), ("Kano", False), ("Ibadan", False)]),

            ("single_choice", "Which planet is known as the Red Planet?",
             [("Venus", False), ("Mars", True), ("Jupiter", False), ("Saturn", False)]),

            ("multiple_choice", "Which are African countries?",
             [("Nigeria", True), ("Ghana", True), ("Brazil", False), ("Kenya", True)]),

            ("single_choice", "How many continents are commonly recognised?",
             [("Five", False), ("Six", False), ("Seven", True), ("Eight", False)]),

            ("single_choice", "Which ocean is the largest?",
             [("Atlantic", False), ("Indian", False), ("Pacific", True), ("Arctic", False)]),
        ],
    },
    {
        "title": "Demo: Advanced Python Assessment",
        "subject": "Computer Science",
        "description": "Advanced Python concepts and programming techniques.",
        "is_public": False,
        "duration": 35,
        "questions": [
            ("single_choice", "What does a Python decorator primarily do?",
             [("Deletes a function", False), ("Modifies or extends function behaviour", True), ("Creates a database", False), ("Declares a variable", False)]),

            ("multiple_choice", "Which are Python built-in collection types?",
             [("List", True), ("Set", True), ("Dictionary", True), ("Module", False)]),

            ("single_choice", "Which keyword handles exceptions?",
             [("catch", False), ("except", True), ("error", False), ("handle", False)]),

            ("single_choice", "What does the __init__ method do?",
             [("Initialises an object", True), ("Deletes an object", False), ("Imports a module", False), ("Starts a loop", False)]),

            ("single_choice", "Which keyword creates a generator?",
             [("return", False), ("yield", True), ("generate", False), ("async", False)]),
        ],
    },
    {
        "title": "Demo: Mathematics Practice Test",
        "subject": "Mathematics",
        "description": "Private assessment covering algebra and geometry.",
        "is_public": False,
        "duration": 30,
        "questions": [
            ("single_choice", "What is the value of 3² + 4²?",
             [("12", False), ("25", True), ("49", False), ("16", False)]),

            ("single_choice", "What is the derivative of x²?",
             [("x", False), ("2x", True), ("x³", False), ("2", False)]),

            ("multiple_choice", "Which are types of triangles?",
             [("Equilateral", True), ("Isosceles", True), ("Scalene", True), ("Rectangular", False)]),

            ("single_choice", "What is the sum of angles in a triangle?",
             [("90°", False), ("180°", True), ("270°", False), ("360°", False)]),

            ("single_choice", "What is 2/3 + 1/3?",
             [("1/3", False), ("2/3", False), ("1", True), ("2", False)]),
        ],
    },
    {
        "title": "Demo: Biology Class Assessment",
        "subject": "Biology",
        "description": "Private assessment covering genetics and cell biology.",
        "is_public": False,
        "duration": 30,
        "questions": [
            ("single_choice", "What is the basic structural unit of life?",
             [("Tissue", False), ("Cell", True), ("Organ", False), ("System", False)]),

            ("multiple_choice", "Which are nitrogenous bases in DNA?",
             [("Adenine", True), ("Thymine", True), ("Uracil", False), ("Guanine", True)]),

            ("single_choice", "Which organelle is responsible for protein synthesis?",
             [("Ribosome", True), ("Lysosome", False), ("Vacuole", False), ("Mitochondrion", False)]),

            ("single_choice", "What is the full meaning of RNA?",
             [("Ribonucleic Acid", True), ("Ribosomal Nitrogen Acid", False), ("Reactive Nucleic Acid", False), ("Ribose Nuclear Atom", False)]),

            ("single_choice", "Which process produces two genetically identical daughter cells?",
             [("Meiosis", False), ("Mitosis", True), ("Fertilisation", False), ("Mutation", False)]),
        ],
    },
]


def seed_database():
    db = SessionLocal()

    try:
        # Confirm the quiz creator exists
        creator = db.query(Subject).first()

        from models import User

        creator = db.query(User).filter(
            User.id == CREATOR_ID
        ).first()

        if not creator:
            raise ValueError(
                f"User with ID {CREATOR_ID} does not exist."
            )

        created_quizzes = 0
        created_questions = 0

        for data in quiz_data:

            # Reuse existing subjects
            subject = db.query(Subject).filter(
                Subject.name == data["subject"]
            ).first()

            if not subject:
                subject = Subject(
                    name=data["subject"],
                    description=f"Questions and assessments about {data['subject']}."
                )
                db.add(subject)
                db.flush()

            # Prevent duplicate quizzes when rerunning
            quiz = db.query(Quiz).filter(
                Quiz.user_id == CREATOR_ID,
                Quiz.title == data["title"]
            ).first()

            if quiz:
                print(f"Already exists: {data['title']}")
                continue

            quiz = Quiz(
                user_id=CREATOR_ID,
                subject_id=subject.id,
                title=data["title"],
                description=data["description"],
                is_public=data["is_public"],
                duration_minutes=data["duration"]
            )

            db.add(quiz)
            db.flush()

            for question_type, question_text, options in data["questions"]:

                question = Question(
                    quiz_id=quiz.id,
                    question_text=question_text,
                    question_type=question_type
                )

                db.add(question)
                db.flush()

                for option_text, is_correct in options:
                    option = AnswerOption(
                        question_id=question.id,
                        option_text=option_text,
                        is_correct=is_correct
                    )
                    db.add(option)

                created_questions += 1

            created_quizzes += 1
            print(f"Created: {data['title']}")

        db.commit()

        print("\nDatabase seeding completed!")
        print(f"New quizzes created: {created_quizzes}")
        print(f"New questions created: {created_questions}")

    except Exception as error:
        db.rollback()
        print(f"Seeding failed: {error}")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
